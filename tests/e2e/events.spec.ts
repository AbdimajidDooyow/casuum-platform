import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

test("organizer creates, edits and archives an event", async ({ page, browser }, testInfo) => {
  test.setTimeout(150000);
  const accounts = JSON.parse(readFileSync(".casuum-local/accounts.json", "utf8")) as {
    role: string;
    email: string;
    password: string;
  }[];
  const organizer = accounts.find((account) => account.role === "owner")!;
  const title = "Family dinner " + randomUUID().slice(0, 8);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en/auth/login");
  await page.getByLabel("Email address").fill(organizer.email);
  await page.getByLabel("Password", { exact: true }).fill(organizer.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("link", { name: "Create an event" }).click();
  await page.getByLabel("Event name").fill(title);
  await page.locator("select[name=occasion]").selectOption("dinner");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Event date").fill("2028-06-15");
  await page.getByLabel("Venue (optional)").fill("Garden room");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Guest limit").fill("12");
  await page.getByRole("button", { name: "Create an event" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible({ timeout: 25000 });
  await page.getByRole("link", { name: "Invitation", exact: true }).click();
  await page.getByRole("button", { name: "Supper Club" }).click();
  await page.getByLabel("Personal message").fill("Join us at the garden table.");

  await expect(page.getByRole("status").filter({ hasText: "saved" })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Personal message")).toHaveValue("Join us at the garden table.");
  await page.getByRole("button", { name: "Reset design" }).click();
  await expect(page.getByLabel("Personal message")).toHaveValue("");
  await page.getByRole("button", { name: "Undo reset" }).click();
  await expect(page.getByLabel("Personal message")).toHaveValue("Join us at the garden table.");
  const photoUpload = page.getByLabel("Photo (up to 900 KB)");
  await photoUpload.setInputFiles({
    name: "corrupt.png",
    mimeType: "image/png",
    buffer: Buffer.from("Invalid image body"),
  });
  await expect(page.getByRole("alert").filter({ hasText: "complete that request" })).toBeVisible();
  await expect(page.locator("article img")).toHaveCount(0);
  const buffer = await (
    await import("sharp")
  )
    .default({ create: { width: 16, height: 16, channels: 3, background: "#788875" } })
    .png()
    .toBuffer();
  await photoUpload.setInputFiles({ name: "upload.png", mimeType: "image/png", buffer });
  await expect(page.getByRole("button", { name: "Remove photo" })).toBeVisible();
  const image = page.locator("article img");
  await image.scrollIntoViewIfNeeded();
  const src = await image.getAttribute("src");
  const photo = await page.request.get(src!);
  expect(photo.status()).toBe(200);
  expect(photo.headers()["content-type"]).toBe("image/webp");
  expect(photo.headers()["cache-control"]).toContain("no-store");
  await expect
    .poll(() => page.locator("article img").evaluate((el) => (el as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Remove photo" }).click();
  await page.screenshot({
    path: testInfo.outputPath("invitation-mobile.png"),
    fullPage: true,
    caret: "initial",
  });
  await page.getByRole("button", { name: "Publish invitation" }).click();
  await expect(page.getByRole("status").filter({ hasText: "published" })).toBeVisible();
  await page.getByRole("link", { name: title, exact: true }).click();
  await page.getByRole("link", { name: "Guest list" }).click();
  await page.getByRole("button", { name: "Add guest", exact: true }).click();
  await page.getByLabel("Guest name").fill("Sahra Noor");
  await page.getByLabel("People invited").fill("2");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status").filter({ hasText: "saved" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Sahra Noor", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Import CSV", exact: true }).click();
  await page.getByLabel("CSV file").setInputFiles({
    name: "guests.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("name,seats,contact,group_name\nAsha,2,,Family"),
  });
  await page.getByRole("dialog").getByRole("button", { name: "Import CSV" }).click();
  await expect(page.getByRole("dialog").getByRole("status")).toContainText("saved");
  await page.keyboard.press("Escape");
  await expect(page.getByText("Asha", { exact: true })).toBeVisible();
  await page
    .getByRole("listitem")
    .filter({ hasText: "Sahra Noor" })
    .getByRole("button", { name: "Invite", exact: true })
    .click();
  await page.getByRole("button", { name: "Create guest link" }).click();
  await expect(page.getByLabel("Guest link")).toHaveValue(/#[a-f0-9]{64}$/);
  const guestPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await guestPage.goto(await page.getByLabel("Guest link").inputValue());
  await expect(guestPage.getByRole("heading", { name: "Sahra Noor" })).toBeVisible();
  await guestPage.getByRole("button", { name: "Open invitation" }).click();
  await guestPage.getByLabel("How many will attend?").fill("2");
  await guestPage.getByRole("button", { name: "Save reply" }).click();
  await expect(guestPage.getByRole("status").filter({ hasText: "Confirmed · 2" })).toBeVisible({
    timeout: 15000,
  });
  await expect(guestPage.getByAltText("Entry QR code")).toBeVisible({ timeout: 15000 });
  await guestPage.close();
  await page.keyboard.press("Escape");
  const exportResult = await page.request.get(page.url() + "/export");
  expect(await exportResult.text()).toContain('"Asha","2"');
  await page.getByRole("link", { name: title, exact: true }).click();
  await page.getByRole("link", { name: "At the door" }).click();
  await page.getByLabel("Find guest by name").fill("Sahra");
  await page.getByRole("button", { name: "Search guests" }).click();
  await page.getByRole("button", { name: "Sahra Noor · 2 remaining" }).click();
  await page.getByRole("button", { name: "Confirm admission" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Guest welcomed" })).toBeVisible();
  await page.getByRole("link", { name: title, exact: true }).click();
  await page.getByRole("link", { name: "Event report", exact: true }).click();
  await expect(
    page
      .locator("dl div")
      .filter({ has: page.getByText("Welcomed", { exact: true }) })
      .locator("dd"),
  ).toHaveText("1");
  await expect(page.getByRole("heading", { name: "Event report" })).toBeVisible({ timeout: 15000 });
  expect(
    await (
      await page.request.get(
        (await page.getByRole("link", { name: "Download CSV" }).getAttribute("href"))!,
      )
    ).text(),
  ).toContain('"Coming","2"');
  await page.getByRole("link", { name: title, exact: true }).click();
  await page.getByRole("link", { name: "Seating", exact: true }).click();
  await page.getByText("Add a table", { exact: true }).click();
  await page.getByLabel("Table name").fill("Garden");
  await page.getByLabel("Seats", { exact: true }).fill("4");
  await page.getByRole("button", { name: "Save changes" }).first().click();
  await expect(page.getByRole("status").filter({ hasText: "saved" })).toBeVisible();
  const sahra = page.getByRole("listitem").filter({ hasText: "Sahra Noor" });
  await sahra.getByRole("combobox").selectOption({ label: "Garden · 4" });
  await sahra.getByRole("button", { name: "Save changes" }).click();
  await expect(sahra).toContainText("2 · Garden");
  await page.getByLabel("Find guest or table").fill("Garden");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(sahra).toContainText("2 · Garden");
  const seatingCsv = await page.request.get(
    (await page.getByRole("link", { name: "Download seating list" }).getAttribute("href"))!,
  );
  expect(await seatingCsv.text()).toContain('"Sahra Noor","2","Garden"');
  await page.getByRole("link", { name: title, exact: true }).click();
  await page.getByRole("link", { name: "Your team", exact: true }).click();
  await page.getByRole("button", { name: "Invite someone" }).click();
  const family = accounts.find((a) => a.role === "family")!;
  await page.getByLabel("Email address").fill(family.email);
  await page.getByLabel("Guest limit").fill("2");
  await page.getByRole("button", { name: "Create invitation code" }).click();
  await expect(page.getByLabel("Invitation code")).toHaveValue(/^[a-f0-9]{64}$/);
  const code = await page.getByLabel("Invitation code").inputValue();
  await page.keyboard.press("Escape");
  const memberPage = await browser.newPage();
  await memberPage.goto("http://127.0.0.1:3000/en/auth/login");
  await memberPage.getByLabel("Email address").fill(family.email);
  await memberPage.getByLabel("Password", { exact: true }).fill(family.password);
  await memberPage.getByRole("button", { name: "Sign in" }).click();
  await memberPage.getByRole("button", { name: "Join a team" }).click();
  await memberPage.getByLabel("Invitation code").fill(code);
  await memberPage.getByRole("button", { name: "Join team", exact: true }).click();
  await expect(memberPage.getByRole("heading", { name: title })).toBeVisible();
  await memberPage.close();
  await page.reload();
  await expect(
    page.getByRole("listitem").getByText("Family inviter", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: title, exact: true }).click();
  await page.getByRole("link", { name: "Event package", exact: true }).click();
  const receipt = "QA-" + randomUUID();
  await page.getByLabel("Mobile money receipt reference").fill(receipt);
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page.getByRole("status").filter({ hasText: "awaiting review" })).toBeVisible();
  const adminPage = await browser.newPage();
  const admin = accounts.find((a) => a.role === "admin")!;
  await adminPage.goto("http://127.0.0.1:3000/en/auth/login");
  await adminPage.getByLabel("Email address").fill(admin.email);
  await adminPage.getByLabel("Password", { exact: true }).fill(admin.password);
  await adminPage.getByRole("button", { name: "Sign in" }).click();
  await expect(adminPage.getByRole("heading", { name: "Your events" })).toBeVisible();
  await adminPage.goto("http://127.0.0.1:3000/en/admin");
  await adminPage
    .getByRole("listitem")
    .filter({ hasText: receipt })
    .getByRole("button", { name: "Review payment" })
    .click();
  await adminPage.getByRole("dialog").getByRole("button", { name: "Approve payment" }).click();
  await expect(adminPage.getByRole("status").filter({ hasText: "saved" })).toBeVisible();
  await adminPage.close();
  await page.reload();
  await expect(page.getByText("Current package limit · 120")).toBeVisible();
  await page.getByRole("link", { name: title, exact: true }).click();
  await page.getByRole("link", { name: "Event details" }).click();
  await page.getByLabel("Event name").fill(title + " evening");
  await page.getByRole("button", { name: "Save changes", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: title + " evening" })).toBeVisible();
  await page.getByRole("link", { name: "Event details" }).click();
  await page.getByText("Change event status", { exact: true }).click();
  await page.locator("select[name=state]").selectOption("archived");
  await page.getByRole("button", { name: "Save changes" }).last().click();
  await expect(page.getByText("Dinner · Archived")).toBeVisible();
});
