import { test, expect, type BrowserContext } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { parseEnv } from "node:util";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import QRCode from "qrcode";

const env = parseEnv(readFileSync(".env.local", "utf8"));
const accounts = JSON.parse(readFileSync(".casuum-local/accounts.json", "utf8")) as {
  role: string;
  email: string;
  password: string;
}[];
async function session(context: BrowserContext, role: string) {
  expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe("http://127.0.0.1:57421");
  const values = new Map<string, string>();
  const db = createServerClient(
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
    (await db.auth.signInWithPassword(accounts.find((a) => a.role === role)!)).error,
  ).toBeNull();
  await context.addCookies(
    Array.from(values, ([name, value]) => ({ name, value, url: "http://127.0.0.1:3000" })),
  );
  return db;
}

test("a gate operator scans a real QR image, retries a lost confirmation, and sees remaining places", async ({
  browser,
  page,
}, testInfo) => {
  test.setTimeout(150000);
  page.setDefaultTimeout(16000);
  const organizer = await session(page.context(), "owner");
  const event = await organizer.rpc("create_event", {
    event_title: "Garden reception " + randomUUID().slice(0, 8),
    kind: "dinner",
    starts: "2028-06-15T15:00:00Z",
    guest_limit: 12,
    language_code: "en",
  });
  expect(event.error).toBeNull();
  const id = String(event.data),
    base = `http://127.0.0.1:3000/en/events/${id}`;
  const code = await organizer.rpc("create_team_invite", {
    e: id,
    address: accounts.find((a) => a.role === "door")!.email,
    seats: 0,
    role_key: "gate",
  });
  expect(code.error).toBeNull();
  const gate = await browser.newPage({ viewport: { width: 390, height: 844 } });
  gate.setDefaultTimeout(16000);
  const gateDb = await session(gate.context(), "door");
  expect((await gateDb.rpc("join_team", { token: code.data })).error).toBeNull();
  expect(
    (
      await organizer.rpc("save_edition", {
        e: id,
        template: "olive-table",
        version: 1,
        settings: {},
        publish: true,
      })
    ).error,
  ).toBeNull();
  const guest = await organizer.rpc("add_guest", { e: id, guest_name: "Asha Noor", seats: 3 });
  expect(guest.error).toBeNull();
  const invitation = await organizer.rpc("issue_invitation", { e: id, g: guest.data });
  expect(invitation.error).toBeNull();
  const publicGuest = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false } },
  );
  expect(
    (await publicGuest.rpc("respond", { token: invitation.data, attending_count: 3, extra: 1 }))
      .error,
  ).toBeNull();
  const invitationView = await publicGuest.rpc("read_invitation", { token: invitation.data });
  const qr = await QRCode.toDataURL("casuum:entry:" + invitationView.data.pass, {
    width: 330,
    margin: 4,
  });
  const invalid = await QRCode.toDataURL("casuum:entry:" + "0".repeat(64), {
    width: 330,
    margin: 4,
  });

  // Inject only the camera input. The browser still runs the real decoder and local Supabase RPCs.
  await gate.addInitScript(
    ({ qr, invalid }) => {
      const original = navigator.mediaDevices;
      Object.defineProperty(original, "getUserMedia", {
        value: async () => {
          const mode = sessionStorage.getItem("test-camera");
          if (!mode) throw new DOMException("Permission refused", "NotAllowedError");
          const image = new Image();
          image.src = mode === "invalid" ? invalid : qr;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = 640;
          canvas.height = 480;
          const ctx = canvas.getContext("2d")!;
          const stream = canvas.captureStream(12);
          const track = stream.getVideoTracks()[0];
          const timer = setInterval(() => {
            if (track.readyState === "ended") {
              clearInterval(timer);
              return;
            }
            ctx.fillStyle = "white";
            ctx.fillRect(0, 0, 640, 480);
            ctx.drawImage(image, 155, 75);
          }, 60);
          return stream;
        },
      });
    },
    { qr, invalid },
  );

  await page.goto(base);
  await expect(page.getByRole("region", { name: "Needs attention" })).toContainText(
    "extra-place requests",
  );
  let changeFrames = 0;
  const realtimeEvents: string[] = [];
  page.on("websocket", (ws) => {
    if (!ws.url().includes("/realtime/")) return;
    ws.on("socketerror", () => realtimeEvents.push("socket error"));
    ws.on("framereceived", (frame) => {
      const raw = String(frame.payload);
      const event = JSON.parse(raw);
      const name = Array.isArray(event) ? event[3] : event.event;
      const payload = Array.isArray(event) ? event[4] : event.payload;
      realtimeEvents.push(name + (payload?.status ? " " + payload.status : ""));
      if (name === "system" && payload?.status === "error")
        realtimeEvents.push(String(payload.message).replace(/eyJ[\w.-]+/g, "[redacted]"));
      if (name === "postgres_changes" && raw.includes("event_updates")) changeFrames++;
    });
  });
  await page.goto(base + "/report");
  await expect(page.getByRole("heading", { name: "Event report" })).toBeVisible();
  await expect.poll(() => realtimeEvents, { timeout: 15000 }).toContain("phx_reply ok");
  await gate.goto(base + "/entry");
  await gate.getByRole("button", { name: "Scan entry pass" }).click();
  await expect(gate.getByRole("alert").filter({ hasText: "Camera unavailable" })).toBeVisible();
  await expect(gate.getByLabel("Find guest by name")).toBeFocused();

  await gate.evaluate(() => sessionStorage.setItem("test-camera", "invalid"));
  await gate.getByRole("button", { name: "Scan entry pass" }).click();
  await expect(gate.getByText("This pass can’t be used for this event.")).toBeVisible();

  await gate.evaluate(() => sessionStorage.setItem("test-camera", "valid"));
  await gate.getByRole("button", { name: "Scan entry pass" }).click();
  await expect(gate.getByRole("heading", { name: "Asha Noor" })).toBeVisible();
  await expect(gate.getByText("3 remaining", { exact: true })).toBeVisible();
  const confirm = gate.getByRole("button", { name: "Confirm admission" });
  await gate.route("**/entry", async (route) => {
    if (route.request().method() !== "POST") {
      await route.continue();
      return;
    }
    const response = await route.fetch();
    expect(response.ok()).toBe(true);
    await route.abort("connectionreset");
  });
  await confirm.click();
  await expect(gate.getByRole("button", { name: "Retry this check-in" })).toBeVisible();
  await gate.context().setOffline(true);
  await expect(gate.getByText(/You’re offline/)).toBeVisible();
  await expect(gate.getByRole("button", { name: "Retry this check-in" })).toBeDisabled();
  await gate.context().setOffline(false);
  await gate.unroute("**/entry");
  await gate.getByRole("button", { name: "Retry this check-in" }).click();
  await expect(gate.getByText("Guest welcomed.", { exact: true })).toBeVisible();
  await expect.poll(() => realtimeEvents, { timeout: 8000 }).toContain("postgres_changes");
  await expect.poll(() => changeFrames, { timeout: 8000 }).toBeGreaterThan(0);
  const welcomed = page
    .locator("dl div")
    .filter({ has: page.getByText("Welcomed", { exact: true }) })
    .locator("dd");
  await expect(welcomed).toHaveText("1", { timeout: 18000 });
  await expect(gate.getByText("1 welcomed", { exact: true })).toBeVisible();

  await gate.getByRole("button", { name: "Scan entry pass" }).click();
  await expect(gate.getByText("2 remaining", { exact: true })).toBeVisible();
  await gate.getByRole("button", { name: "Add one person" }).click();
  await expect(gate.getByLabel("People arriving now")).toHaveValue("2");
  await expect(gate.getByRole("button", { name: "Add one person" })).toBeDisabled();
  await confirm.click();
  await expect(gate.getByText("3 welcomed", { exact: true })).toBeVisible();
  await gate.getByRole("button", { name: "Scan entry pass" }).click();
  await expect(gate.getByText("Everyone on this pass has already been welcomed.")).toBeVisible();
  await expect(confirm).toHaveCount(0);
  expect(await gate.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await gate.screenshot({
    path: testInfo.outputPath("gate-mobile.png"),
    fullPage: true,
    caret: "initial",
  });

  await page.goto(base + "/entry");
  await page.getByLabel("Find guest by name").fill("Asha");
  await page.getByRole("button", { name: "Search guests" }).click();
  await page.getByRole("button", { name: "Asha Noor · 0 remaining" }).click();
  await page.getByText("Correct an admission", { exact: true }).click();
  await page.getByLabel("Correction reason").fill("One guest was counted twice");
  await page.getByRole("button", { name: "Save correction" }).click();
  await expect(page.getByText("Admission corrected.", { exact: true })).toBeVisible();
  await page.goto(base + "/report");
  await expect(welcomed).toHaveText("2");
  const csv = await page.request.get(base + "/report/export");
  expect(await csv.text()).toContain('"Welcomed","2"');
  await page.screenshot({
    path: testInfo.outputPath("report-desktop.png"),
    fullPage: true,
    caret: "initial",
  });
  await gate.close();
});
