import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { test, expect, type Page } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { templates } from "../../src/features/invitations/catalog";

const env = parseEnv(readFileSync(".env.local", "utf8"));
const accounts = JSON.parse(readFileSync(".casuum-local/accounts.json", "utf8")) as {
  role: string;
  email: string;
  password: string;
}[];
async function eventFixture(page: Page) {
  expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe("http://127.0.0.1:57421");
  const account = accounts.find((a) => a.role === "owner")!;
  const cookies = new Map<string, string>();
  const db = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => Array.from(cookies, ([name, value]) => ({ name, value })),
        setAll: (entries) => entries.forEach(({ name, value }) => cookies.set(name, value)),
      },
    },
  );
  expect((await db.auth.signInWithPassword(account)).error).toBeNull();
  const result = await db.rpc("create_event", {
    event_title: "Phase review " + randomUUID(),
    kind: "dinner",
    starts: "2028-06-15T15:00:00Z",
    guest_limit: 30,
    language_code: "en",
    location: "Mogadishu International Convention Centre",
  });
  expect(result.error).toBeNull();
  await page
    .context()
    .addCookies(
      Array.from(cookies, ([name, value]) => ({ name, value, url: "http://127.0.0.1:3000" })),
    );
  return { id: String(result.data), db };
}

test("all designs keep long invitation text visible at phone width and offer a wider proof", async ({
  page,
}, testInfo) => {
  test.setTimeout(120000);
  const { id } = await eventFixture(page);
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto(`/en/events/${id}/design`);
  await page
    .getByLabel("Invitation title")
    .fill("Asha and Mohamed invite their families and friends to celebrate together in Mogadishu");
  await page
    .getByLabel("Personal message")
    .fill(
      "We would love to share an evening of dinner, music and good company with you. ".repeat(4),
    );
  for (const template of templates) {
    await page.getByRole("button", { name: template.name, exact: true }).click();
    const paper = page.getByRole("article", { name: template.name, exact: true });
    expect(
      await paper.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return Array.from(el.children).every((child) => {
          const content = child.getBoundingClientRect();
          return (
            content.bottom <= box.bottom && content.right <= box.right && content.left >= box.left
          );
        });
      }),
      template.name,
    ).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.screenshot({
    path: testInfo.outputPath("invitation-320.png"),
    fullPage: true,
    caret: "initial",
  });
  const mobile = await page.getByRole("article").boundingBox();
  await page.getByRole("button", { name: "Desktop", exact: true }).click();
  await expect(page.getByRole("button", { name: "Desktop", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect((await page.getByRole("article").boundingBox())!.width).toBeGreaterThan(mobile!.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.setViewportSize({ width: 768, height: 1024 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(768);
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.screenshot({
    path: testInfo.outputPath("invitation-desktop.png"),
    fullPage: true,
    caret: "initial",
  });
});

test("mobile guest list searches, sorts, paginates, edits and retains removed guests", async ({
  page,
}, testInfo) => {
  test.setTimeout(90000);
  const { id, db } = await eventFixture(page);
  const guests = Array.from({ length: 26 }, (_, i) => ({
    name: "Guest " + String(i).padStart(2, "0"),
    seats: 1,
    contact: i === 25 ? "late@example.test" : "",
    group_name: i === 25 ? "Garden table" : "",
  }));
  expect((await db.rpc("import_guests", { e: id, entries: guests })).error).toBeNull();
  const last = await db.rpc("add_guest", { e: id, guest_name: "Newest guest", seats: 1 });
  expect(last.error).toBeNull();
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto(`/en/events/${id}/guests`);
  await expect(page.getByText("Guest 00", { exact: true })).toBeVisible();
  await expect(page.getByText("Guest 25", { exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "Continue", exact: true }).click();
  await expect(page.getByText("Guest 25", { exact: true })).toBeVisible();
  await page.getByLabel("Sort by").selectOption("recent");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("listitem").first()).toContainText("Newest guest");
  await page.getByLabel("Find a guest").fill("late@example.test");
  await page.getByRole("combobox", { name: "Reply", exact: true }).selectOption("pending");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  const guest = page.getByRole("listitem").filter({ hasText: "Guest 25" });
  await expect(guest).toContainText("No link yet");
  await expect(guest).toContainText("Awaiting reply");
  await expect(guest).toContainText("No arrivals");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.screenshot({
    path: testInfo.outputPath("guests-320.png"),
    fullPage: true,
    caret: "initial",
  });
  await guest.getByRole("button", { name: "Edit guest" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Guest name" }).fill("Edited guest");
  await dialog.getByRole("button", { name: "Save changes" }).click();

  await expect(dialog.getByRole("status")).toContainText("saved");
  await page.keyboard.press("Escape");
  await page
    .getByRole("listitem")
    .filter({ hasText: "Edited guest" })
    .getByRole("button", { name: "Edit guest" })
    .click();
  await dialog.getByText("Remove guest", { exact: true }).click();
  await dialog.getByRole("button", { name: "Confirm removal" }).click();
  await expect(page.getByRole("heading", { name: "No matching guests." })).toBeVisible();
  await page.getByRole("link", { name: "Removed guests" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Edited guest" })).toContainText(
    "Access closed",
  );
});
