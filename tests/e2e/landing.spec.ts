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

test("the sample opens a private, reversible preview and shares only the design", async ({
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
  await capturePage(page, info.outputPath("invitations-desktop.png"));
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
    await capturePage(page, info.outputPath("invitations-somali.png"));
    await page.getByRole("button", { name: "Fur tusaalaha casuumaadda arooska" }).tap();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toHaveCSS("animation-name", "none");
    await dialog.getByRole("textbox").fill("Maryan Nuur");
    await expect(dialog.getByRole("article")).toContainText("Ku socota Maryan Nuur");
    await checkAccess(page);
    await dialog.getByRole("button", { name: "Xir tusaalaha" }).tap();
    await page.getByRole("button", { name: "Liiska" }).tap();
    await page.getByRole("banner").getByRole("link", { name: "Su’aalo" }).tap();
    await page.locator("summary").first().tap();
    await expect(page.locator("details p").first()).toBeVisible();
    await page.locator("summary").last().tap();
    await expect(page.locator("details p").last()).toBeVisible();
  });

  test("a missing postcard background does not block the invitation or app links", async ({
    page,
  }) => {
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
test("dragging browses without opening a card and the studio design can be compared with its cover", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const fan = page.locator("#invitations");
  const garden = fan.getByRole("button", { name: "Preview Garden Letter" });
  await garden.scrollIntoViewIfNeeded();
  const bounds = await garden.boundingBox();
  if (!bounds) throw Error("Garden Letter must be visible");
  const x = bounds.x + bounds.width / 2,
    y = bounds.y + bounds.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 140, y, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await fan.getByRole("button", { name: "Preview Silk Knot" }).click();
  const sample = page.getByRole("dialog");
  await sample.getByRole("button", { name: "See sample cover" }).click();
  await expect(sample.locator('[data-design="silk-knot"]')).toBeVisible();
  await sample.getByRole("button", { name: "See studio template" }).click();
  await expect(sample.locator("[data-design]")).toHaveCount(0);
  await page.keyboard.press("Escape");
});

test("the whole workflow is readable without interacting in both languages", async ({ page }) => {
  await page.goto("/#how-it-works");
  const guide = page.locator("#how-it-works");
  await expect(guide.locator("input, button")).toHaveCount(0);
  for (const [width, lang] of [
    [1440, "en"],
    [820, "en"],
    [375, "en"],
    [320, "so"],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    if (lang === "so") await page.getByRole("combobox").selectOption(lang);
    const titles =
      lang === "en"
        ? ["Design your invite", "Share a link", "Welcome guests"]
        : ["Samee casuumaad", "Dir xiriirka", "Soo dhawee martida"];
    await expect(guide.getByRole("listitem")).toHaveCount(3);
    for (const title of titles) {
      await expect(guide.getByRole("heading", { name: title, exact: true })).toBeVisible();
    }
    for (const explanation of await guide.locator("li p").all())
      await expect(explanation).toBeVisible();
    expect(await guide.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBeTruthy();
  }
});

test("sample guest replies update the host list and its filters", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(page.getByText(/share a personal link with each guest/)).toBeVisible();
  await expect(page.getByText(/WhatsApp/)).toHaveCount(0);
  const replies = page.locator("#replies");
  const list = page.locator("#guest-list");
  const guest = list.getByRole("listitem").filter({ hasText: "Ayaan" });
  await expect(guest).toContainText("Waiting");
  await replies.getByRole("button", { name: "Yes, I’m coming" }).click();
  await replies.getByRole("link", { name: "See Ayaan’s reply" }).click();
  await expect(guest).toContainText("Going");
  await list.getByRole("button", { name: "Going 3" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(3);
  await list.getByRole("button", { name: "Waiting 1" }).click();
  await expect(guest).toHaveCount(0);
  await replies.getByRole("button", { name: "Can’t make it" }).click();
  await expect(guest).toContainText("Declined");
  await expect(list.getByRole("button", { name: "Declined 2" })).toBeVisible();
  await page.getByRole("combobox").selectOption("so");
  await expect(guest).toContainText("Cudur daar");
  await expect(page.getByText(/marti kasta u dir xiriir u gaar ah/)).toBeVisible();
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 375);
});

test("design links exclude guest data and remain selectable without clipboard access", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          if (document.documentElement.dataset.copied) throw new Error("Permission denied");
          document.documentElement.dataset.copied = text;
        },
      },
    });
  });
  await page.goto("/#design=silk-knot&lang=en");
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Try a guest name").fill("Samira");
  const copy = dialog.getByRole("button", { name: "Copy design link" });
  await copy.click();
  const url = new URL("/#design=silk-knot&lang=en", page.url()).href;
  await expect(page.locator("html")).toHaveAttribute("data-copied", url);
  await dialog.getByRole("button", { name: "Link copied" }).click();
  await expect(dialog.getByLabel("Select and copy this link")).toHaveValue(url);
});

test("the decorative footer invitation moves into view once without a hover", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  const artwork = footer.locator("[data-footer-envelope]");
  const letter = artwork.locator("[data-footer-letter]");
  await expect(footer.getByRole("link", { name: "Create an invitation" })).toHaveAttribute(
    "href",
    "/en/auth/register",
  );
  await expect(footer.getByRole("button")).toHaveCount(0);
  const verticalOffset = () =>
    letter.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).f);
  await expect.poll(verticalOffset).toBeGreaterThan(0);
  await artwork.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect.poll(verticalOffset).toBeCloseTo(0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await artwork.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect.poll(verticalOffset).toBeCloseTo(0);
});

test.describe("the footer on a phone", () => {
  test.use({ hasTouch: true, reducedMotion: "reduce", viewport: { width: 320, height: 740 } });
  test("Somali links and the envelope work without motion", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("combobox").selectOption("so");
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "Samee casuumaad" })).toHaveAttribute(
      "href",
      "/so/auth/register",
    );
    const artwork = footer.locator("[data-footer-envelope]");
    await artwork.scrollIntoViewIfNeeded();
    await expect(artwork).toBeInViewport();
    await expect(artwork.locator("[data-footer-letter]")).toHaveCSS("transform", "none");
    await expect(footer.getByRole("button")).toHaveCount(0);
    await expect(footer).toHaveJSProperty("scrollWidth", 320);
    await checkFooterLinks(page, true);
  });
});
async function checkFooterLinks(page: Page, touch: boolean) {
  const footer = page.getByRole("contentinfo");
  const nav = footer.getByRole("navigation");
  await expect(nav.getByRole("link")).toHaveCount(4);
  await expect(footer.locator('a[href="#top"], a[href$="/events"]')).toHaveCount(0);
  for (const hash of ["#invitations", "#how-it-works", "#replies", "#faq"]) {
    const link = nav.locator(`a[href="${hash}"]`);
    if (touch) await link.tap();
    else await link.click();
    await expect(page).toHaveURL(new RegExp(hash + "$"));
    await expect(page.locator(hash)).toBeInViewport();
  }
}

test("each desktop footer link reaches its own section", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await checkFooterLinks(page, false);
});
test("the hero starts at first paint and never restarts on hydration", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  let releaseScripts!: () => void;
  const scriptsReady = new Promise<void>((resolve) => {
    releaseScripts = resolve;
  });
  await page.route("**/_next/static/**/*.js", async (route) => {
    await scriptsReady;
    await route.continue();
  });
  try {
    await page.goto("/", { waitUntil: "commit" });
    const heading = page.getByRole("heading", { level: 1 });
    const path = heading.locator("path");
    await expect(heading).toHaveText("Invitations that click.");
    const sequence = await heading.evaluate((el) => {
      const words = Array.from(el.querySelectorAll("[data-hero-word]"));
      return [...words, el.querySelector("path")!].map((target) => {
        const animation = target.getAnimations()[0];
        return {
          start: animation.startTime,
          delay: animation.effect!.getTiming().delay,
          end: animation.effect!.getComputedTiming().endTime,
        };
      });
    });
    expect(sequence[0].delay).toBe(0);
    expect(sequence.map(({ start }) => start)).toEqual(Array(4).fill(sequence[0].start));
    expect(sequence[3].delay).toBeGreaterThan(sequence[2].end);
    await expect(path).toHaveCSS("stroke-dashoffset", "0px");
    releaseScripts();
    await page.waitForLoadState("load");
    await expect(path).toHaveCSS("stroke-dashoffset", "0px");
    await page.getByRole("combobox").selectOption("so");
    await expect(heading).toHaveText("Waad casuuman tahay.");
    await expect(heading.locator("[data-hero-word]").first()).toHaveCSS("animation-name", "none");
  } finally {
    releaseScripts();
  }
});
