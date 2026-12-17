import { test, expect, type Page } from "@playwright/test";
import axe from "axe-core";
import { createClient } from "@supabase/supabase-js";
import { parseEnv } from "node:util";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

async function audit(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ content: axe.source });
  const results = await page.evaluate(async () => {
    const { violations } = await window.axe.run({
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    });
    return violations.map(({ id, nodes }) => ({
      id,
      nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
    }));
  });
  expect(results).toEqual([]);
}

test("Somali and English sign-in have keyboard access and readable controls", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/en/auth/login");
  await audit(page);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#content")).toBeFocused();
  await page.goto("/so/auth/login");
  await expect(page.getByRole("heading", { name: "Soo dhawoow." })).toBeVisible();
  await expect(page.locator('div[lang="so"]').getByLabel("Cinwaanka iimaylka")).toBeVisible();
  await audit(page);
});

test("a Somali invitation loads and accepts a reply with reduced motion on a slow mobile connection", async ({
  page,
}, info) => {
  test.setTimeout(100000);
  const env = parseEnv(readFileSync(".env.local", "utf8"));
  expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe("http://127.0.0.1:57421");
  const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false },
  });
  const owner = JSON.parse(readFileSync(".casuum-local/accounts.json", "utf8")).find(
    (a: { role: string }) => a.role === "owner",
  );
  expect((await db.auth.signInWithPassword(owner)).error).toBeNull();
  const id = randomUUID();
  const event = await db.rpc("create_event", {
    event_title: "Kulan gaar ah " + id.slice(0, 8),
    kind: "dinner",
    guest_limit: 8,
    starts: "2028-06-15T15:00:00Z",
    language_code: "so",
  });
  expect(event.error).toBeNull();
  const e = event.data;
  expect(
    (
      await db.rpc("save_edition", {
        e,
        template: "garden-letter",
        version: 1,
        settings: {},
        publish: true,
      })
    ).error,
  ).toBeNull();
  const group = await db.rpc("add_guest", { e, guest_name: "Maryan Nuur", seats: 2 });
  expect(group.error).toBeNull();
  const result = await db.rpc("issue_invitation", { e, g: group.data });
  expect(result.error).toBeNull();

  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  // Warm the compiler before applying network conditions.
  await page.request.get("/so/i");
  const network = await page.context().newCDPSession(page);
  await network.send("Network.enable");
  await network.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: 37500,
    uploadThroughput: 12500,
    connectionType: "cellular3g",
  });
  const response = await page.goto("/so/i#" + result.data, { waitUntil: "domcontentloaded" });
  expect(response?.headers()["referrer-policy"]).toBe("no-referrer");
  expect(response?.headers()["cache-control"]).toContain("no-store");
  const open = page.getByRole("button", { name: "Fur casuumaadda" });
  await expect(open).toBeVisible({ timeout: 45000 });
  await open.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Ma imanaysaa?" })).toBeVisible();
  expect(
    await page
      .getByRole("article")
      .locator("..")
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("none");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole("button", { name: "Kaydi jawaabta" }).click();
  await expect(page.getByText("La xaqiijiyay · 1")).toBeVisible({ timeout: 12000 });
  await expect(page.getByRole("img", { name: "Koodhka gelitaanka" })).toBeVisible({
    timeout: 12000,
  });
  await audit(page);
  await page.screenshot({
    path: info.outputPath("somali-invitation-320.png"),
    fullPage: true,
    caret: "initial",
  });
});
