import { test, expect, type APIRequestContext } from "@playwright/test";
import { randomUUID } from "node:crypto";
async function mailLink(request: APIRequestContext, to: string) {
  let message = "";
  await expect
    .poll(
      async () => {
        const r = await request.get("http://127.0.0.1:57424/api/v1/search", {
          params: { query: "to:" + to },
        });
        const result = await r.json();
        message = result.messages?.[0]?.ID || "";
        return Boolean(message);
      },
      { timeout: 20000 },
    )
    .toBe(true);
  const r = await request.get("http://127.0.0.1:57424/api/v1/message/" + message);
  const email = await r.json();
  const match = String(email.HTML).match(/href="([^"]*\/auth\/v1\/verify[^"]+)"/);
  if (!match) throw Error("Local verification email had no action link");
  return match[1].replaceAll("&amp;", "&");
}
test("registration, email verification, settings, sign out, recovery and account closure", async ({
  page,
  request,
}) => {
  const email = "qa-" + randomUUID() + "@example.test",
    password = randomUUID(),
    nextPassword = randomUUID();
  await page.goto("http://localhost:3000/en/events");
  await expect(page).toHaveURL(/auth\/login/);
  await page.getByRole("link", { name: "Create account" }).click();
  await page.getByLabel("Your name").fill("Sahra");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Check your inbox" })).toBeVisible();
  await page.goto(await mailLink(request, email));
  await expect(page.getByRole("heading", { name: "Your events" })).toBeVisible();
  await page.getByRole("link", { name: "Your account" }).click();
  await page.getByLabel("Your name").fill("Sahra Noor");
  await page.getByLabel("Language", { exact: true }).selectOption("so");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByLabel("Magacaaga")).toHaveValue("Sahra Noor");
  await page.getByRole("button", { name: "Ka bax" }).click();
  await page.goto("http://localhost:3000/en/auth/recover");
  const first = await request.get("http://127.0.0.1:57424/api/v1/search", {
    params: { query: "to:" + email },
  });
  const oldId = (await first.json()).messages[0].ID;
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  // Wait for the recovery response to set the PKCE cookie before opening the email.
  await expect(page.getByRole("status").filter({ hasText: "Check your inbox" })).toBeVisible();
  await expect
    .poll(async () => {
      const r = await request.get("http://127.0.0.1:57424/api/v1/search", {
        params: { query: "to:" + email },
      });
      return (await r.json()).messages[0].ID;
    })
    .not.toBe(oldId);
  await page.goto(await mailLink(request, email));
  await expect(page.getByRole("heading", { name: "Choose a new password." })).toBeVisible();
  await page.getByLabel("New password").fill(nextPassword);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByRole("heading", { name: "Your events" })).toBeVisible();
  await page.getByRole("link", { name: "Your account" }).click();
  const closeAccount = page.getByRole("button", { name: "Close account", exact: true });
  await closeAccount.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(closeAccount).toBeFocused();
  await closeAccount.click();
  await page.getByLabel("Confirm your password").fill(nextPassword);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Close my account" }).click();
  await expect(page).toHaveURL(/auth\/login/);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(nextPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText("Check your email");
});
