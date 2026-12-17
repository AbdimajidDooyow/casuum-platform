import { test, expect, type Page, type TestInfo } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { parseEnv } from "node:util";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

const env = parseEnv(readFileSync(".env.local", "utf8"));
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const accounts = JSON.parse(readFileSync(".casuum-local/accounts.json", "utf8")) as {
  role: string;
  email: string;
  password: string;
}[];
async function session(page: Page, role: string) {
  expect(url).toBe("http://127.0.0.1:57421");
  const values = new Map<string, string>();
  const db = createServerClient(url, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => Array.from(values, ([name, value]) => ({ name, value })),
      setAll: (entries) => entries.forEach(({ name, value }) => values.set(name, value)),
    },
  });
  expect(
    (await db.auth.signInWithPassword(accounts.find((a) => a.role === role)!)).error,
  ).toBeNull();
  await page
    .context()
    .addCookies(
      Array.from(values, ([name, value]) => ({ name, value, url: "http://127.0.0.1:3000" })),
    );
  return db;
}
async function capture(page: Page, info: TestInfo, width: number, name: string) {
  await page.setViewportSize({ width, height: 850 });
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({
    path: info.outputPath(name + "-" + width + ".png"),
    animations: "disabled",
    caret: "initial",
    fullPage: false,
  });
}
const createEvent = (name: string) => ({
  event_title: name,
  kind: "dinner",
  starts: "2028-06-15T15:00:00Z",
  guest_limit: 12,
  language_code: "en",
});
test("an owner tests failed, canceled, pending and successful payments and sees the ledger", async ({
  page,
}, info) => {
  test.setTimeout(140000);
  const db = await session(page, "owner");
  const { data: id, error } = await db.rpc(
    "create_event",
    createEvent("Garden dinner " + randomUUID().slice(0, 6)),
  );
  expect(error).toBeNull();
  await page.goto("/en/admin");
  await expect(page.getByRole("heading", { name: "Casuum administration" })).toHaveCount(0);
  const path = "/en/events/" + id + "/billing";
  await page.goto(path);
  const submit = page.getByRole("button", { name: "Run test payment" });
  await expect(submit).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole("radio").first().locator("..")).toHaveCSS("display", "grid");
  for (const width of [1366, 768, 320]) await capture(page, info, width, "billing");
  for (const status of ["failed", "canceled", "pending"]) {
    await page.getByLabel("Test result").selectOption(status);
    await submit.click();
    await expect(
      page
        .getByRole(status === "failed" ? "alert" : "status")
        .filter({ hasText: new RegExp(status, "i") }),
    ).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("Current package limit · 30")).toBeVisible();
  }
  await page.reload();
  await page.getByLabel("Test result").selectOption("successful");
  await page.getByRole("button", { name: "Finish test payment" }).click();
  await expect(page.getByText("Current package limit · 120")).toBeVisible({ timeout: 15000 });
  await page.getByText("Transaction details").first().click();
  await expect(page.getByText(/#\d+ · Successful/)).toBeVisible();
  await capture(page, info, 390, "history");
  const records = await db.from("payments").select("status").eq("event_id", id).order("created_at");
  expect(records.data?.map((r) => r.status)).toEqual(["failed", "canceled", "successful"]);
  await page.goto("/so/events/" + id + "/billing");
  await expect(page.getByRole("heading", { name: "Lacagihii hore" })).toBeVisible();
  await capture(page, info, 320, "somali");
});

test("administrator configures a package, handles support, suspends and restores a user and event, and checks the audit", async ({
  page,
}, info) => {
  test.setTimeout(150000);
  const db = await session(page, "admin");
  const root = createClient(url, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  const email = randomUUID() + "@example.test",
    password = randomUUID(),
    suffix = randomUUID().slice(0, 6);
  const person = "Test organizer " + suffix;
  const { data, error } = await root.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: person },
  });
  expect(error).toBeNull();
  const user = createClient(url, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false },
  });
  expect((await user.auth.signInWithPassword({ email, password })).error).toBeNull();
  const title = "Family gathering " + suffix;
  const event = await user.rpc("create_event", createEvent(title));
  expect(event.error).toBeNull();
  const question = "How can I change my package? " + suffix;
  expect((await user.rpc("request_help", { body: question })).error).toBeNull();
  const name = "Garden " + suffix;
  await page.goto("/en/admin?tab=packages");
  const dialog = page.getByRole("dialog");
  await expect(page.getByRole("button", { name: "Create package" })).toBeVisible({
    timeout: 20000,
  });
  await capture(page, info, 1440, "packages");
  await page.getByRole("button", { name: "Create package" }).click();
  await dialog.getByLabel("Package name").fill(name);
  await dialog.getByLabel("Guest limit").fill("145");
  await dialog.getByLabel("Currency").selectOption("SOS");
  await dialog.getByLabel("Price").fill("25000");
  await dialog.getByLabel("CSV guest import").uncheck();
  await dialog.getByLabel("Available for purchase").uncheck();
  await capture(page, info, 390, "editor");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  const saved = async () => {
    await expect(dialog).toHaveCount(0, { timeout: 15000 });
    await expect(page.getByRole("status").filter({ hasText: "saved" })).toBeVisible();
  };
  await saved();
  const row = (text: string) => page.getByRole("listitem").filter({ hasText: text });
  await expect(row(name)).toContainText("25,000");
  const history = await db.rpc("admin_history_page", { page_start: 0 });
  expect(
    history.data?.some(
      (entry: { subject: string }) =>
        entry.subject.includes(name) && entry.subject.includes("SOS 25000"),
    ),
  ).toBe(true);
  await row(name).getByRole("button", { name: "Edit package" }).click();
  await expect(dialog.getByLabel("Price")).toHaveValue("25000");
  await dialog.getByLabel("Currency").selectOption("USD");
  await dialog.getByLabel("Price").fill("26.05");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await saved();
  await expect(row(name)).toContainText("26.05");
  expect(
    (await db.from("packages").select("amount_minor,bulk_import,active").eq("name", name).single())
      .data,
  ).toEqual({ amount_minor: 2605, bulk_import: false, active: false });
  const receipt = "TEST-" + randomUUID().toUpperCase();
  const pending = await user.rpc("submit_payment", {
    e: event.data,
    package_key: "local-gathering",
    receipt,
  });
  expect(pending.error).toBeNull();
  await page.goto("/en/admin?tab=payments&open=1");
  await page.getByLabel("Payment reference").fill(receipt);
  await page.getByRole("button", { name: "Search" }).click();
  await page.waitForURL((u) => u.searchParams.get("q") === receipt);
  await row(receipt).getByRole("button", { name: "Review payment" }).click();
  await dialog.getByRole("button", { name: "Reject payment" }).click();
  await saved();
  expect(
    (await user.from("payments").select("status").eq("id", pending.data).single()).data?.status,
  ).toBe("rejected");
  await page.goto("/en/admin?tab=support&open=1");
  await row(question).getByRole("button", { name: "Reply" }).click();
  await dialog.getByLabel("Your reply").fill("Open Event package.");
  await dialog.getByRole("button", { name: "Send reply" }).click();
  await saved();
  expect((await user.from("support_requests").select("response").single()).data?.response).toBe(
    "Open Event package.",
  );
  await page.goto("/en/admin?tab=users");
  await page.getByLabel("Name or email").fill(email);
  await page.getByRole("button", { name: "Search" }).click();
  await expect(row(person)).toBeVisible();
  await capture(page, info, 320, "people");
  const userId = data.user!.id;
  try {
    await row(person).getByRole("button", { name: "Suspend account" }).click();
    await dialog.getByRole("button", { name: "Confirm change" }).click();
    await saved();
    expect((await user.from("events").select("id")).error).toBeTruthy();
    await row(person).getByRole("button", { name: "Restore account" }).click();
    await dialog.getByRole("button", { name: "Confirm change" }).click();
    await saved();
    expect((await user.from("events").select("id")).error).toBeNull();
  } finally {
    if ((await user.from("events").select("id")).error)
      await db.rpc("admin_account_status", { subject_id: userId, suspend: false });
  }
  await page.goto("/en/admin?tab=events&q=" + encodeURIComponent(title));
  await row(title).getByRole("button", { name: "Archive event" }).click();
  await dialog.getByRole("button", { name: "Confirm archive" }).click();
  await saved();
  await row(title).getByRole("button", { name: "Restore to draft" }).click();
  await dialog.getByRole("button", { name: "Confirm restore" }).click();
  await saved();
  await page.goto("/en/admin?tab=audit");
  await expect(page.getByText("Event restored", { exact: true }).first()).toBeVisible();
  await page.goto("/en/admin?tab=templates");
  await expect(page.getByText("Garden Letter")).toBeVisible();
  await page.goto("/en/admin");
  await expect(page.getByLabel("Payment reference")).toBeVisible();
  for (const width of [1280, 768, 390]) await capture(page, info, width, "payments");
});
