// Run after the production build. Exercise a real Next production server on a temporary loopback port.
import test from "node:test";
import assert from "node:assert/strict";
import { createServerClient } from "@supabase/ssr";
import { readFileSync } from "node:fs";
import { createServer } from "node:net";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { smoke } from "../../scripts/release/smoke.mjs";
import { chromium } from "@playwright/test";

test("the production owner checkout blocks both manual and simulated payments", async () => {
  const gateway = process.env.NEXT_PUBLIC_SUPABASE_URL;
  assert.equal(gateway, "http://127.0.0.1:57421");
  const cookies = new Map();
  const db = createServerClient(gateway, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => Array.from(cookies, ([name, value]) => ({ name, value })),
      setAll: (changes) => changes.forEach(({ name, value }) => cookies.set(name, value)),
    },
  });
  const account = JSON.parse(readFileSync(".casuum-local/accounts.json", "utf8")).find(
    (x) => x.role === "owner",
  );
  assert.ifError((await db.auth.signInWithPassword(account)).error);
  const { data: event, error } = await db
    .from("events")
    .select("id")
    .eq("owner_id", account.id)
    .in("state", ["draft", "published"])
    .limit(1)
    .single();
  assert.ifError(error);
  const id = event.id;
  const before = await db.from("payments").select("id").eq("event_id", id).order("id");
  assert.ifError(before.error);
  const host = "127.0.0.1";
  const probe = createServer().listen(0, host);
  await once(probe, "listening");
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  const origin = "http://" + host + ":" + port;
  const server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "--hostname", host, "--port", String(port)],
    {
      windowsHide: true,
      env: { ...process.env, NODE_ENV: "production" },
      stdio: "ignore",
    },
  );
  let browser;
  try {
    for (let n = 0; n < 60; n++) {
      assert.equal(server.exitCode, null, "Local Next production server stopped");
      if (
        await fetch(origin + "/en/auth/login")
          .then((r) => r.ok)
          .catch(() => false)
      )
        break;
      await wait(300);
    }
    await smoke(origin);
    browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "chrome" });
    const page = await browser.newPage();
    await page
      .context()
      .addCookies(Array.from(cookies, ([name, value]) => ({ name, value, url: origin })));
    await page.goto(origin + "/en/events/" + id + "/billing");
    await page.getByText("Payments are disabled.").waitFor({ timeout: 12000 });
    assert.equal(await page.getByLabel("Mobile money receipt reference").count(), 0);
    assert.equal(await page.getByRole("button", { name: "Run test payment" }).count(), 0);
    assert.equal(await page.getByLabel("Test result").count(), 0);
    assert.equal(await page.getByRole("radio").count(), 0);
    const records = await db.from("payments").select("id").eq("event_id", id).order("id");
    assert.ifError(records.error);
    assert.deepEqual(records.data, before.data);
  } finally {
    server.kill();
    await browser?.close();
  }
});
