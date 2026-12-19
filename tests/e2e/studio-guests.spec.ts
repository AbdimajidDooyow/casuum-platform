import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { test, expect, type Page } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { collections, occasions, type Occasion } from "../../src/features/invitations/catalog";
import sharp from "sharp";
import axe from "axe-core";

const env = parseEnv(readFileSync(".env.local", "utf8"));
const accounts = JSON.parse(readFileSync(".casuum-local/accounts.json", "utf8")) as {
  role: string;
  email: string;
  password: string;
}[];
async function eventFixture(page: Page, kind: Occasion = "dinner") {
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
    kind,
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

test("gallery follows the saved occasion and renders just the nearby previews", async ({
  page,
}, info) => {
  test.setTimeout(180000);
  for (const [i, kind] of occasions.entries()) {
    const width = [320, 390, 768, 1024, 1366, 1440, 390, 768][i];
    const so = kind === "other";
    await page.setViewportSize({ width, height: 880 });
    const { id } = await eventFixture(page, kind);
    await page.goto("/" + (so ? "so" : "en") + "/events/" + id + "/design");
    const groups = collections(kind);
    const expected = groups.flatMap((g) => g.items);
    const cards = page.locator("[data-template]");
    await expect(cards).toHaveCount(expected.length);
    expect(
      await cards.evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-template"))),
    ).toEqual(expected.map((t) => t.key));
    await cards.first().locator("svg[data-ready=true]").waitFor();
    expect(await cards.locator("svg[data-print]").count()).toBeLessThan(18);
    if (!so) {
      await page.getByLabel("Invitation title").fill("The gathering");
      await page.getByLabel("Personal message").fill("Come celebrate with us");
    }
    await page
      .getByRole("button", { name: so ? "Ballaarso naqshadaha" : "Expand gallery" })
      .click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator("[data-template]")).toHaveCount(expected.length);
    await dialog.locator("[data-template]").last().scrollIntoViewIfNeeded();
    await dialog.locator("[data-template]").last().locator("[data-ready=true]").waitFor();
    await expect(dialog.locator("[data-template]").first().locator("[data-print]")).toHaveCount(0);
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    const style = groups[17 - i];
    if (width <= 840) await dialog.getByRole("combobox").selectOption(style.style);
    else
      await dialog
        .getByRole("navigation")
        .getByRole("button", { name: new RegExp(style.style) })
        .click();
    await expect(cards).toHaveCount(style.items.length);
    const choice = cards.first();
    await choice.locator("svg[data-ready=true]").waitFor();
    const proof = await choice.locator("svg[data-print]").textContent();
    const snapshot = (el: Element) =>
      Array.from(el.querySelectorAll("[data-layer]"), (l) => [
        l.getAttribute("transform"),
        l.getAttribute("color"),
        l.textContent,
      ]);
    const layers = await choice.evaluate(snapshot);
    if (!so) expect(proof).toContain("Come celebrate with us");
    await page.screenshot({ path: info.outputPath(kind + "-gallery.png") });
    await choice.click();
    await expect(dialog).not.toBeVisible();
    await page.locator("article svg[data-ready=true]").waitFor();
    expect(await page.locator("article").evaluate(snapshot)).toEqual(layers);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page
      .getByRole("combobox", { name: so ? "Kala saar naqshadaha" : "Filter designs" })
      .selectOption("");
    await expect(cards).toHaveCount(expected.length);
  }
});

test("all dinner designs keep long invitation text visible at phone width and offer a wider proof", async ({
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
  for (const template of collections("dinner").flatMap((g) => g.items)) {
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

test("studio creates, recovers, exports and publishes layered artwork", async ({
  page,
  browser,
}, info) => {
  test.setTimeout(180000);
  page.setDefaultTimeout(12000);
  const { id, db } = await eventFixture(page);
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await page.setViewportSize({ width: 1366, height: 915 });
  await page.goto("/en/events/" + id + "/design");
  await page.locator("article svg[data-ready=true]").waitFor();
  await page.getByLabel("Invitation title").fill("Hodan & Ali");
  await btn("Orchard Wall").click();
  await page.getByLabel("Personal message").fill("Together by the sea");
  await expect(page.getByRole("status")).toContainText("saved", { timeout: 15000 });
  await page.screenshot({ path: info.outputPath("studio.png") });
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(async () =>
    (
      await window.axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } })
    ).violations.map((v) => [v.id, v.nodes[0].target]),
  );
  expect.soft(violations).toEqual([]);
  await btn("Start from Scratch").click();
  await btn("Place event details").click();
  await btn("Add").click();
  await page.getByLabel("Search library").fill("flower");
  await btn("Poppy").click();
  const last = page.locator("article [data-layer]").last();
  const before = await last.getAttribute("transform");
  const box = (await page.locator("[data-hit]").last().boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 80, box.y - 60, { steps: 5 });
  await page.mouse.up();
  await expect(last).not.toHaveAttribute("transform", before!);
  await btn("Duplicate").click();
  await expect(page.locator("[data-hit]")).toHaveCount(7);
  await btn("Undo").click();
  await expect(page.locator("[data-hit]")).toHaveCount(6);
  await btn("Redo").click();
  for (const box of await page.getByLabel("Select Poppy").all()) await box.check();
  await btn("Group").click();
  await btn("Edit").click();
  await btn("Lock").click();
  await expect(page.locator("[data-hit]")).toHaveCount(5);
  await btn("Unlock").click();
  await btn("Design").click();
  await page.getByLabel("Filter designs").selectOption("Photographic");
  await btn("Wide Angle").click();
  const buffer = await sharp({
    create: { width: 200, height: 300, channels: 3, background: "#158775" },
  })
    .png()
    .toBuffer();
  const photo = { buffer, name: "test.png", mimeType: "image/png" };
  await page.getByLabel("Photo (up to 900 KB)").setInputFiles(photo);
  await btn("Remove photo").waitFor();
  await btn("Guest").click();
  await page.getByLabel("Guest gallery").setInputFiles(photo);
  await btn("Remove 1").waitFor();
  await page.getByLabel("Seal initials").fill("HA");
  await page.getByLabel("Show countdown").check();
  await page.getByLabel("Music").selectOption("tide");
  await btn("Guest preview").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("HA", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Open invitation" }).click();
  await expect(dialog.getByText("Preview only.", { exact: false })).toBeVisible();
  await dialog.getByRole("button", { name: "Play music" }).click();
  await dialog.getByRole("button", { name: "Pause music" }).click();
  await page.keyboard.press("Escape");
  const downloaded = page.waitForEvent("download", { timeout: 12000 });
  await btn("Export PNG").click();
  const path = info.outputPath("print.png");
  await (await downloaded).saveAs(path);
  const file = sharp(path);
  expect(await file.metadata()).toMatchObject({ width: 1200, height: 1680 });
  const pixel = await file
    .clone()
    .extract({ left: 600, top: 400, width: 1, height: 1 })
    .raw()
    .toBuffer();
  expect(pixel[1]).toBeGreaterThan(100);
  expect(pixel[0]).toBeLessThan(45);
  await btn("Design").click();
  await page.getByLabel("Personal message").fill("Recovered from this tab");
  await page.reload();
  await btn("Recover").click();
  await expect(page.getByLabel("Personal message")).toHaveValue("Recovered from this tab");
  await btn("Publish invitation").click();
  await expect(page.getByRole("status")).toContainText("published", { timeout: 15000 });
  const g = await db.rpc("add_guest", { e: id, guest_name: "Maryan", seats: 2 });
  const token = await db.rpc("issue_invitation", { e: id, g: g.data });
  expect(token.error).toBeNull();
  const guest = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await guest.goto("/en/i#" + token.data);
  await guest.getByRole("button", { name: "Open invitation" }).click();
  await expect(guest.getByText("Starts in", { exact: false })).toBeVisible();
  await expect(guest.getByAltText("Photo 1")).toBeVisible();
  await expect(guest.locator("article")).toContainText("Recovered from this tab");
  await guest.getByRole("button", { name: "Save reply" }).click();
  await expect(guest.getByAltText("Entry QR code")).toBeVisible();
  await guest.close();
});

test.describe("touch editing", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  test("edits a legacy design without changing an existing guest link", async ({
    page,
    browser,
  }, info) => {
    test.setTimeout(120000);
    const { id, db } = await eventFixture(page);
    const settings = { headline: "Original dinner" };
    expect(
      (
        await db.rpc("save_edition", {
          e: id,
          template: "olive-table",
          version: 1,
          settings,
          publish: true,
        })
      ).error,
    ).toBeNull();
    const g = await db.rpc("add_guest", { e: id, guest_name: "Ayaan", seats: 1 });
    const { data: token } = await db.rpc("issue_invitation", { e: id, g: g.data });
    const btn = (name: string) => page.getByRole("button", { name, exact: true });
    await page.goto("/en/events/" + id + "/design");
    await expect(page.locator("article")).toContainText("Original dinner");
    await btn("Edit in studio").tap();
    await btn("Layers").tap();
    await btn("title").tap();
    await page.getByText("Position & size", { exact: true }).tap();
    await page.getByLabel("Rotate", { exact: true }).fill("12");
    await page.getByLabel("Width", { exact: true }).fill("410");
    await expect(
      page.locator('article [data-layer]:has(text[aria-label="Original dinner"])'),
    ).toHaveAttribute("transform", /rotate\(12 205/);
    await btn("Add").tap();
    await page.getByLabel("Search library").fill("palette");
    await btn("Lagoon").tap();
    await expect(page.locator("article svg[data-print] > rect")).toHaveAttribute("fill", "#d7f1ed");
    await btn("Design").tap();
    await page.getByLabel("Invitation title").fill("Updated dinner");
    await btn("Publish invitation").tap();
    await expect(page.getByRole("status")).toContainText("published", { timeout: 15000 });
    await page.screenshot({ path: info.outputPath("touch.png") });
    const guest = await browser.newPage();
    await guest.goto("/en/i#" + token);
    await guest.getByRole("button", { name: "Open invitation" }).click();
    await expect(guest.locator("article")).toContainText("Original dinner");
    await expect(guest.locator("article svg[data-print]")).toHaveCount(0);
    await guest.close();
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
  // This guest may already be visible before the filtered page replaces the list.
  await expect(page.getByRole("listitem")).toHaveCount(1);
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
