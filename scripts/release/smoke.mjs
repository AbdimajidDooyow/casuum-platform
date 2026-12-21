import { setTimeout as delay } from "node:timers/promises";
import { requireCheck } from "./checks.mjs";

// Public, read-only paths only. Never log bodies, cookies, redirect parameters or tokens.
export async function smoke(origin, revision) {
  requireCheck(
    /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin) ||
      /^http:\/\/127\.0\.0\.1:\d+$/.test(origin),
    "Invalid smoke test origin",
  );
  async function request(path, status) {
    const response = await fetch(origin + path, {
      redirect: "manual",
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });
    requireCheck(response.status === status, path + " returned HTTP " + response.status);
    return response;
  }
  const home = await request("/", 200);
  requireCheck((await home.text()).includes("Casuum"), "Missing home page");
  requireCheck(home.headers.get("x-content-type-options") === "nosniff", "Missing safety headers");
  if (revision)
    requireCheck(home.headers.get("x-casuum-revision") === revision, "Wrong deployment revision");
  for (const locale of ["en", "so"]) {
    const login = "/" + locale + "/auth/login";
    const auth = await request(login, 200);
    requireCheck((await auth.text()).includes('type="password"'), "Sign in form unavailable");
    if (revision) {
      const registration = await request("/" + locale + "/auth/register", 200);
      requireCheck(
        (await registration.text()).includes('type="email"'),
        "Registration unavailable",
      );
      const callback = await request("/auth/confirm?lang=" + locale, 307);
      requireCheck(
        callback.headers.get("location") === origin + "/" + locale + "/auth/recover" &&
          callback.headers.get("referrer-policy") === "no-referrer",
        "Incorrect production account recovery origin",
      );
    }
    const redirect = await request("/" + locale + "/events", 307);
    requireCheck(
      new URL(redirect.headers.get("location"), origin).href === origin + login &&
        redirect.headers.get("cache-control")?.includes("no-store"),
      "Private route redirect or caching failed",
    );
    const guest = await request("/" + locale + "/i", 200);
    requireCheck(
      guest.headers.get("referrer-policy") === "no-referrer" &&
        guest.headers.get("x-robots-tag")?.includes("noindex"),
      "Missing guest privacy headers",
    );
  }
}

export async function verifyRelease(origin, revision) {
  for (let attempt = 1; ; attempt++) {
    try {
      await smoke(origin, revision);
      console.log("Read-only smoke checks passed at " + origin);
      return;
    } catch (err) {
      if (attempt >= 5) throw err;
      await delay(5000);
    }
  }
}
