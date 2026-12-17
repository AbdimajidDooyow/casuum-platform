import { test, expect } from "@playwright/test";
for (const [width, height] of [
  [320, 740],
  [390, 844],
  [768, 1024],
  [1280, 800],
  [1440, 1000],
]) {
  test(`Sign-in composition at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    await page.goto("/en/auth/login");
    await expect(page.getByRole("heading", { name: "Welcome back." })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({
      path: testInfo.outputPath("sign-in.png"),
      fullPage: true,
      animations: "disabled",
      caret: "initial",
    });
    await page.getByLabel("English, switch language", { exact: true }).press("Enter");
    await page.getByRole("link", { name: "Af Soomaali" }).click();
    await expect(page.getByRole("heading", { name: "Soo dhawoow." })).toBeVisible();
    await page.getByRole("link", { name: "Samee akoon" }).click();
    await expect(page.getByLabel("Magacaaga")).toBeVisible();
  });
}
