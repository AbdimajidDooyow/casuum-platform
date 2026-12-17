import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from "node:fs";

// Local-only fixture credentials are unique to this checkout. Keep these out of browser bundles.
export async function seedLocal(status) {
  if (status.API_URL !== "http://127.0.0.1:57421")
    throw new Error("Refusing to seed a non-Casuum endpoint.");
  const adminKey = status.SERVICE_ROLE_KEY || status.SECRET_KEY;
  const publicKey = status.ANON_KEY || status.PUBLISHABLE_KEY;
  if (!adminKey || !publicKey) throw new Error("Local Auth keys unavailable.");
  const file = ".casuum-local/accounts.json";
  mkdirSync(".casuum-local", { recursive: true, mode: 0o700 });
  if (!existsSync(file)) {
    const suffix = randomBytes(6).toString("hex");
    const accounts = ["owner", "family", "door", "other"].map((role) => ({
      role,
      email: role + "-" + suffix + "@example.test",
      password: randomBytes(24).toString("base64url"),
      id: randomUUID(),
    }));
    writeFileSync(file, JSON.stringify(accounts, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  }
  const accounts = JSON.parse(readFileSync(file, "utf8"));
  if (!accounts.some((a) => a.role === "admin")) {
    accounts.push({
      role: "admin",
      email: "admin-" + randomBytes(8).toString("hex") + "@example.test",
      password: randomBytes(24).toString("base64url"),
      id: randomUUID(),
    });
    writeFileSync(file + ".tmp", JSON.stringify(accounts, null, 2) + "\n", { mode: 0o600 });
    renameSync(file + ".tmp", file);
  }
  const adminHeaders = {
    apikey: adminKey,
    Authorization: "Bearer " + adminKey,
    "Content-Type": "application/json",
  };
  for (const account of accounts) {
    const existing = await fetch(status.API_URL + "/auth/v1/admin/users/" + account.id, {
      headers: adminHeaders,
    });
    if (existing.status === 404) {
      const created = await fetch(status.API_URL + "/auth/v1/admin/users", {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify({
          id: account.id,
          email: account.email,
          password: account.password,
          email_confirm: true,
          user_metadata: {
            display_name: {
              owner: "Ayaan",
              family: "Sahra",
              door: "Idris",
              other: "Hodan",
              admin: "Local reviewer",
            }[account.role],
            locale: "en",
          },
        }),
      });
      if (!created.ok) throw new Error("Local account creation failed (" + created.status + ").");
    } else if (!existing.ok || (await existing.json()).email !== account.email)
      throw new Error("Local fixture identity mismatch.");
  }
  const owner = accounts.find((account) => account.role === "owner");
  const session = await fetch(status.API_URL + "/auth/v1/token?grant_type=password", {
    method: "POST",
    headers: { apikey: publicKey, "Content-Type": "application/json" },
    body: JSON.stringify({ email: owner.email, password: owner.password }),
  });
  if (!session.ok) throw new Error("Local owner could not sign in.");
  const { access_token } = await session.json();
  const headers = {
    apikey: publicKey,
    Authorization: "Bearer " + access_token,
    "Content-Type": "application/json",
  };
  const existing = await fetch(status.API_URL + "/rest/v1/events?select=id&limit=1", { headers });
  if (!existing.ok) throw new Error("Local event read failed.");
  if (!(await existing.json()).length) {
    const start = new Date();
    start.setUTCDate(start.getUTCDate() + 28);
    start.setUTCHours(15, 0, 0, 0);
    const created = await fetch(status.API_URL + "/rest/v1/rpc/create_event", {
      method: "POST",
      headers,
      body: JSON.stringify({
        event_title: "Ayaan’s family dinner",
        kind: "dinner",
        starts: start.toISOString(),
        guest_limit: 18,
        language_code: "en",
        location: "Mogadishu",
      }),
    });
    if (!created.ok)
      throw new Error("Local sample event creation failed (" + created.status + ").");
  }
}
