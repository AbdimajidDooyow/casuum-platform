import { expect, test, type Page } from "@playwright/test";
import axe from "axe-core";

async function capturePage(page: Page, path: string) {
  await page.locator("footer").scrollIntoViewIfNeeded();
  await page.evaluate(async () => {
    await Promise.all(Array.from(document.images, (image) => image.decode()));
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.screenshot({ path, fullPage: true, animations: "disabled" });
}

async function checkAccess(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ content: axe.source });
  const issues = await page.evaluate(async () => {
    const { violations } = await window.axe.run({
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    });
    return violations.map(({ id, nodes }) => ({
      id,
      nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
    }));
  });
  expect(issues).toEqual([]);
}

test("the letter opens a private, reversible preview and shares only the design", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const writes: string[] = [];
  page.on("request", (req) => {
    if (req.method() === "POST") writes.push(new URL(req.url()).pathname);
  });
  await page.goto("/");
  const hero = page.getByRole("button", { name: "Open a sample wedding invitation" });
  await expect(page.getByRole("link", { name: "Create an invitation" }).first()).toHaveAttribute(
    "href",
    "/en/auth/register",
  );
  await expect(page.getByRole("banner").getByRole("link", { name: "Open app" })).toHaveAttribute(
    "href",
    "/en/events",
  );
  await checkAccess(page);
  await capturePage(page, info.outputPath("coast-desktop.png"));
  await hero.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS("opacity", "1");
  await dialog.getByLabel("Try a guest name").fill("Sagal");
  await expect(dialog.getByRole("article")).toContainText("For Sagal");
  await dialog.getByRole("button", { name: "I’ll be there" }).click();
  await expect(dialog.getByText("Sample entry pass")).toBeVisible();
  const download = page.waitForEvent("download");
  await dialog.getByRole("link", { name: "Save your postcard" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("casuum.jpg");
  await file.saveAs(info.outputPath("casuum.jpg"));
  await checkAccess(page);
  await dialog.getByRole("button", { name: "Change reply" }).click();
  await dialog.getByRole("button", { name: "I can’t make it" }).click();
  await expect(dialog.getByText("We’ll miss you!")).toBeVisible();
  const href = await dialog.getByRole("link", { name: /WhatsApp/ }).getAttribute("href");
  const share = new URL(href!);
  expect(share.hostname).toBe("wa.me");
  const message = share.searchParams.get("text")!;
  expect(message).not.toContain("Sagal");
  const design = new URL(message.split(" ").at(-1)!);
  expect(design.hash).toBe("#design=garden-letter&lang=en");
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(hero).toBeFocused();
  await page.goto(design.href);
  await expect(dialog.getByRole("article", { name: "Garden Letter" })).toBeVisible();
  await expect(dialog.getByLabel("Try a guest name")).toHaveValue("");
  expect(writes.filter((path) => !path.startsWith("/_next/"))).toEqual([]);
});

test("the whole invitation collection works with keyboard controls", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#invitations");
  const gallery = page.locator("#invitations");
  const next = gallery.getByRole("button", { name: "Next invitation" });
  const preview = gallery.getByRole("button", { name: /Preview/ });
  const names = new Set();
  for (let i = 0; i < 20; i++) {
    names.add(await preview.getAttribute("aria-label"));
    await next.click();
  }
  expect(names.size).toBe(20);
  await expect(preview).toHaveAccessibleName("Preview Garden Letter");
  await preview.focus();
  await page.keyboard.press("ArrowRight");
  await expect(preview).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog").getByRole("article", { name: "Silk Knot" })).toBeVisible();
  await page.getByRole("button", { name: "Close preview" }).click();
  await expect(preview).toBeFocused();
});

test.describe("small screens", () => {
  test.use({ hasTouch: true, reducedMotion: "reduce" });
  test("Somali navigation, touch, guest view and FAQs", async ({ page }, info) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto("/");
    await page.getByRole("combobox").selectOption("so");
    await expect(
      page.getByRole("banner").getByRole("link", { name: "Fur Casuum" }),
    ).toHaveAttribute("href", "/so/events");
    await expect(page.getByRole("link", { name: "Samee casuumaad" }).first()).toHaveAttribute(
      "href",
      "/so/auth/register",
    );
    await checkAccess(page);
    await capturePage(page, info.outputPath("coast-somali.png"));
    await page.getByRole("button", { name: "Fur tusaalaha casuumaadda arooska" }).tap();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toHaveCSS("animation-name", "none");
    await dialog.getByRole("textbox").fill("Maryan Nuur");
    await expect(dialog.getByRole("article")).toContainText("Ku socota Maryan Nuur");
    await checkAccess(page);
    await dialog.getByRole("button", { name: "Xir tusaalaha" }).tap();
    await page.getByRole("button", { name: "Liiska" }).tap();
    await page.getByRole("link", { name: "Su’aalo" }).tap();
    await page.locator("summary").first().tap();
    await expect(page.locator("details p").first()).toBeVisible();
    await page.locator("summary").last().tap();
    await expect(page.locator("details p").last()).toBeVisible();
  });

  test("a missing illustration does not block the invitation or app links", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.route("**/*.webp", (route) => route.abort());
    await page.goto("/");
    await page.getByRole("button", { name: /Open a sample/ }).tap();
    await page.getByRole("button", { name: "I’ll be there" }).tap();
    await expect(page.getByText("Sample entry pass")).toBeVisible();
    await page.getByRole("button", { name: "Close preview" }).tap();
    await expect(page.getByRole("link", { name: "Create an invitation" }).first()).toBeVisible();
  });
});
