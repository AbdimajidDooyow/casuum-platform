import { test, expect, type BrowserContext } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { parseEnv } from "node:util";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import sharp from "sharp";

const env = parseEnv(readFileSync(".env.local", "utf8"));
const accounts = JSON.parse(readFileSync(".casuum-local/accounts.json", "utf8")) as {
  role: string;
  email: string;
  password: string;
}[];
async function session(context: BrowserContext, role: string) {
  expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe("http://127.0.0.1:57421");
  const values = new Map<string, string>();
  const client = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => Array.from(values, ([name, value]) => ({ name, value })),
        setAll: (entries) => entries.forEach(({ name, value }) => values.set(name, value)),
      },
    },
  );
  expect(
    (await client.auth.signInWithPassword(accounts.find((a) => a.role === role)!)).error,
  ).toBeNull();
  await context.addCookies(
    Array.from(values, ([name, value]) => ({ name, value, url: "http://127.0.0.1:3000" })),
  );
  return client;
}

test("a family inviter shares a private link and the guest replies without an account", async ({
  browser,
  page,
}, testInfo) => {
  test.setTimeout(120000);
  page.setDefaultTimeout(15000);
  const owner = await session(page.context(), "owner");
  const event = await owner.rpc("create_event", {
    event_title: "Family dinner " + randomUUID().slice(0, 8),
    kind: "dinner",
    starts: "2028-06-15T15:00:00Z",
    guest_limit: 8,
    language_code: "en",
  });
  expect(event.error).toBeNull();
  const id = String(event.data),
    base = `http://127.0.0.1:3000/en/events/${id}`;
  await page.goto(base + "/team");
  await page.getByRole("button", { name: "Invite someone" }).click();
  const invite = page.getByRole("dialog");
  await invite
    .getByRole("textbox", { name: "Email address" })
    .fill(accounts.find((a) => a.role === "door")!.email);
  await invite.getByRole("combobox").selectOption("gate");
  await invite.getByRole("button", { name: "Create invitation code" }).click();
  await expect(invite.getByRole("textbox", { name: "Invitation code" })).toHaveValue(
    /^[a-f0-9]{64}$/,
  );
  await page.keyboard.press("Escape");

  const family = await browser.newPage({
    viewport: { width: 390, height: 844 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  family.setDefaultTimeout(15000);
  const familyClient = await session(family.context(), "family");
  const inviteCode = await owner.rpc("create_team_invite", {
    e: id,
    address: accounts.find((a) => a.role === "family")!.email,
    role_key: "inviter",
    seats: 3,
  });
  expect(inviteCode.error).toBeNull();
  await family.goto("http://127.0.0.1:3000/en/events");
  await family.getByRole("button", { name: "Join a team" }).click();
  await family.getByRole("textbox", { name: "Invitation code" }).fill(String(inviteCode.data));
  await family.getByRole("button", { name: "Join team", exact: true }).click();
  await expect(family.getByRole("heading", { name: "Invite your guests" })).toBeVisible();
  await family.goto(base + "/design");
  await expect(family.getByText(/This page could not be found/)).toBeVisible();
  await family.goto(base);
  const photo = await sharp({
    create: { width: 20, height: 20, channels: 3, background: "#723831" },
  })
    .webp()
    .toBuffer();
  expect((await owner.storage.from("invitation-assets").list(id)).error).toBeNull();
  // Use the normal studio photo upload, then publish the saved draft.
  await page.goto(base + "/design");
  // Confirm the editor has hydrated before setting the file input.
  const desktopPreview = page.getByRole("button", { name: "Desktop", exact: true });
  await desktopPreview.click();
  await expect(desktopPreview).toHaveAttribute("aria-pressed", "true");
  await page
    .getByLabel("Photo (up to 900 KB)")
    .setInputFiles({ name: "invite.webp", mimeType: "image/webp", buffer: photo });
  await expect(page.getByRole("button", { name: "Remove photo" })).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: "Publish invitation" }).click();
  await expect(page.getByRole("status").filter({ hasText: "published" })).toBeVisible();

  await family.getByRole("link", { name: "Guest list", exact: true }).click();
  await expect(family.getByText("3 guest places left for you")).toBeVisible();
  await family.getByRole("button", { name: "Add guest", exact: true }).click();
  const add = family.getByRole("dialog");
  await add.getByRole("textbox", { name: "Guest name" }).fill("Asha Noor");
  await add.getByRole("spinbutton", { name: "People invited" }).fill("2");
  await add.getByRole("button", { name: "Save changes" }).click();
  await expect(add.getByRole("status")).toContainText("saved");
  await family.keyboard.press("Escape");
  await expect(family.getByText("1 guest place left for you")).toBeVisible();
  await family
    .getByRole("listitem")
    .filter({ hasText: "Asha Noor" })
    .getByRole("button", { name: "Invite", exact: true })
    .click();
  const sharing = family.getByRole("dialog");
  await sharing.getByRole("button", { name: "Create guest link" }).click();
  const link = sharing.getByRole("textbox", { name: "Guest link" });
  await expect(link).toHaveValue(/#[a-f0-9]{64}$/);
  const url = await link.inputValue();
  const whatsApp = new URL(
    (await sharing.getByRole("link", { name: "WhatsApp" }).getAttribute("href"))!,
  );
  expect(whatsApp.searchParams.get("text")).toContain(url);
  await sharing.getByRole("button", { name: "Copy link" }).click();
  await expect(sharing.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await family.evaluate(() => navigator.clipboard.readText())).toBe(url);

  const guest = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  guest.setDefaultTimeout(15000);
  await guest.goto(url);
  await expect(guest.getByRole("heading", { name: "Asha Noor" })).toBeVisible();
  await expect(guest.getByRole("article")).toHaveCount(0);
  await guest.getByRole("button", { name: "Open invitation" }).click();
  const cover = guest.locator("article img");
  await cover.scrollIntoViewIfNeeded();
  await expect
    .poll(() => cover.evaluate((el) => (el as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await guest.getByRole("button", { name: "I can’t come" }).click();
  await expect(guest.getByText("You’ve declined")).toBeVisible();
  await guest.getByRole("spinbutton", { name: "How many will attend?" }).fill("2");
  await guest.getByText("Ask for extra places").click();
  await guest.getByRole("spinbutton", { name: "Extra places requested" }).fill("1");
  await guest.getByRole("button", { name: "Save reply" }).click();
  await expect(guest.getByText("Your request for extra places is awaiting review.")).toBeVisible();

  await page.goto(base + "/guests");
  const row = page.getByRole("listitem").filter({ hasText: "Asha Noor" });
  await expect(row).toContainText("Invitation opened");
  await row.getByRole("button", { name: "Extra places requested · 1" }).click();
  await page.getByRole("button", { name: "Approve places" }).click();
  await expect(row.getByRole("button", { name: "Extra places requested · 1" })).toHaveCount(0);
  await guest.reload();
  await guest.getByRole("button", { name: "Open invitation" }).click();
  await expect(guest.getByText(/Your extra places were approved/)).toBeVisible();
  await guest.getByRole("spinbutton", { name: "How many will attend?" }).fill("3");
  await guest.getByRole("button", { name: "Save reply" }).click();
  await expect(guest.getByText("Confirmed · 3")).toBeVisible();
  await expect(guest.getByAltText("Entry QR code")).toBeVisible();
  expect(await guest.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  const downloadPromise = guest.waitForEvent("download");
  await guest.getByRole("button", { name: "Download invitation" }).click();
  const download = await downloadPromise;
  const file = readFileSync((await download.path())!, "utf8");
  expect(file).toContain("Asha Noor");
  expect(file).not.toContain(url.split("#")[1]);
  await guest.screenshot({
    path: testInfo.outputPath("invitation-mobile.png"),
    fullPage: true,
    caret: "initial",
  });

  await guest.setViewportSize({ width: 768, height: 1024 });
  expect(await guest.evaluate(() => document.documentElement.scrollWidth)).toBe(768);
  await guest.setViewportSize({ width: 1366, height: 920 });
  await guest.screenshot({
    path: testInfo.outputPath("invitation-desktop.png"),
    fullPage: true,
    caret: "initial",
  });

  await sharing.getByText("Replace guest link", { exact: true }).click();
  await sharing.getByRole("button", { name: "Replace link and pass" }).click();
  await expect(link).not.toHaveValue(url);
  const replacement = await link.inputValue();
  expect(replacement).toMatch(/#[a-f0-9]{64}$/);
  await guest.reload();
  await expect(
    guest.getByRole("heading", { name: "This invitation couldn’t be opened." }),
  ).toBeVisible();
  await guest.goto(replacement);
  await expect(guest.getByRole("button", { name: "Open invitation" })).toBeVisible();
  await sharing.getByText("Revoke guest link", { exact: true }).click();
  await sharing.getByRole("button", { name: "Confirm revocation" }).click();
  await expect(sharing.getByText(/entry pass are revoked/)).toBeVisible();
  await guest.reload();
  await expect(
    guest.getByRole("heading", { name: "This invitation couldn’t be opened." }),
  ).toBeVisible();
  const added = await familyClient.rpc("guest_list", { e: id });
  expect(added.data?.[0]?.invitation_status).toBe("revoked");
  await guest.close();
  await family.close();
});

test("co-organizers can publish, invite and view the report through event tools, without owner controls", async ({
  page,
  browser,
}) => {
  test.setTimeout(120000);
  const owner = await session(page.context(), "owner");
  const event = await owner.rpc("create_event", {
    event_title: "Team dinner " + randomUUID().slice(0, 8),
    kind: "dinner",
    starts: "2028-06-15T15:00:00Z",
    guest_limit: 12,
    language_code: "en",
  });
  expect(event.error).toBeNull();
  const id = String(event.data);
  const invitation = await owner.rpc("create_team_invite", {
    e: id,
    address: accounts.find((a) => a.role === "other")!.email,
    role_key: "co_organizer",
    seats: 0,
  });
  expect(invitation.error).toBeNull();
  const member = await browser.newPage({
    viewport: { width: 768, height: 960 },
    reducedMotion: "reduce",
  });
  member.setDefaultTimeout(15000);
  try {
    const client = await session(member.context(), "other");
    expect((await client.rpc("join_team", { token: invitation.data })).error).toBeNull();
    const base = "http://127.0.0.1:3000/en/events/" + id;
    await member.goto(base);
    await expect(member.getByRole("link", { name: /Event package|Event details/ })).toHaveCount(0);
    await member.getByRole("link", { name: "Invitation", exact: true }).click();
    await member.getByText("Lettering, color and venue").click();
    await member.getByRole("combobox", { name: "Lettering" }).selectOption("classic");
    await member.getByRole("button", { name: "Publish invitation" }).click();
    await member.getByRole("link", { name: "Guest list", exact: true }).click();
    await member.getByRole("button", { name: "Add guest" }).click();
    await member.getByLabel("Guest name").fill("Nimco");
    await member.getByText("Contact and group").click();
    await member.getByLabel("Group (optional)", { exact: true }).fill("Family");
    await member.getByRole("button", { name: "Save changes" }).click();
    await expect(member.getByRole("dialog").getByRole("status")).toContainText("saved");
    await member.keyboard.press("Escape");
    await member.getByRole("link", { name: /awaiting reply/ }).click();
    await expect(member.getByText("Nimco", { exact: true })).toBeVisible();
    await member.getByText("Event tools", { exact: true }).click();
    await expect(member.getByRole("link", { name: /Event package|Event details/ })).toHaveCount(0);
    await member.getByRole("link", { name: "Event report", exact: true }).click();
    await expect(member.locator("dl div").filter({ hasText: "Invited" }).locator("dd")).toHaveText(
      "1",
    );
    await member.goto(base + "/billing");
    await expect(member.getByText(/This page could not be found/)).toBeVisible();
  } finally {
    await member.close();
  }
});
