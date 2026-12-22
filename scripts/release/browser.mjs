import { chromium } from "@playwright/test";
import { resolve4 } from "node:dns/promises";
import { connect } from "node:tls";
import { once } from "node:events";
import { requireCheck } from "./checks.mjs";

// This runs on a clean runner without a Supabase credential or Vercel token.
// No credentials, guest links, form submissions, screenshots or traces.
const origin = process.env.APP_ORIGIN;
requireCheck(/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin), "Unexpected preview origin");
const host = new URL(origin).hostname;
console.log("DNS A records for", host, await resolve4(host));
const socket = connect({ host, port: 443, servername: host, rejectUnauthorized: true });
socket.setTimeout(20000, () => socket.destroy(new Error("Public TLS handshake timed out")));
try {
  await once(socket, "secureConnect");
  requireCheck(socket.authorized, "Public certificate rejected");
  console.log(
    "Verified HTTPS",
    host,
    socket.remoteAddress,
    socket.getProtocol(),
    "certificate expires",
    socket.getPeerCertificate().valid_to,
  );
} finally {
  socket.destroy();
}
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "chrome" });
try {
  for (const [lang, width, height] of [
    ["en", 1366, 900],
    ["so", 390, 844],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
    let pageErrors = 0;
    page.on("pageerror", (error) => {
      pageErrors++;
      const code = /Minified React error #(\d+)/.exec(error.message)?.[1];
      console.error("Public page exception", lang, width, code ? "React " + code : "runtime");
    });
    async function open(path) {
      const response = await page.goto(origin + path, {
        waitUntil: "domcontentloaded",
        timeout: 45000,
      });
      requireCheck(response?.ok(), "Page failed " + path);
      requireCheck(new URL(page.url()).origin === origin, "Unexpected navigation");
      await page.locator("body").waitFor();
      return response;
    }
    const home = await open("/");
    requireCheck(
      (await home.headerValue("x-casuum-revision")) === process.env.GITHUB_SHA,
      "Unexpected revision",
    );
    await page.getByRole("main").waitFor();
    const login = "/" + lang + "/auth/login";
    await open("/" + lang + "/events");
    requireCheck(page.url() === origin + login, "Expected sign-in redirect");
    await page.locator('input[type="password"]').waitFor();
    requireCheck(await page.locator('input[type="email"]').isVisible(), "Email field missing");
    await open("/" + lang + "/auth/register");
    await page.locator('input[name="name"]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(
      () => document.querySelectorAll('svg[data-print][data-ready="true"]').length > 0,
    );
    if (lang === "so") {
      const proof = await page.locator("svg[data-print]").first().textContent();
      requireCheck(
        proof?.includes("Juun 15, 2028") && proof.includes("6:00 GD"),
        "Somali invitation text changed during hydration",
      );
    }
    requireCheck(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      "Registration overflows",
    );
    requireCheck(
      !/sb_secret_[\w-]{20,}|127\.0\.0\.1:57421|@example\.test|localhost:57424/.test(
        await page.content(),
      ),
      "Private or local configuration in response",
    );
    requireCheck(pageErrors === 0, "Browser exception during smoke check");
    await page.close();
    console.log("Public Chrome checks passed", lang, width + "px");
  }
} finally {
  await browser.close();
}
