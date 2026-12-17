import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.equal(url, "http://127.0.0.1:57421");
const accounts = JSON.parse(readFileSync(".casuum-local/accounts.json", "utf8"));
const client = (key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) =>
  createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const ok = ({ data, error }) => {
  assert.ifError(error);
  return data;
};
async function login(role) {
  const db = client(),
    { email, password } = accounts.find((account) => account.role === role);
  const user = ok(await db.auth.signInWithPassword({ email, password })).user;
  return { db, user };
}

const count = Number(process.env.CASUUM_LOAD_GUESTS ?? 3000);
const workers = Number(process.env.CASUUM_LOAD_WORKERS ?? 20);
assert(Number.isInteger(count) && count >= 300 && count <= 10000);
assert(Number.isInteger(workers) && workers >= 1 && workers <= 40);
const [{ db: owner, user }, { db: admin }, { db: gate }, { db: family }] = await Promise.all(
  ["owner", "admin", "door", "family"].map(login),
);
const anon = client(),
  service = client(process.env.SUPABASE_SECRET_KEY);
const key = "load-" + randomUUID();
const config = {
  package_key: key,
  label: "Local load run",
  limit_count: count + 4,
  price_minor: 1000,
  iso_currency: "USD",
  enabled: true,
  include_seating: true,
  include_import: true,
  expected_revision: 0,
};
const e = ok(
  await owner.rpc("create_event", {
    event_title: key,
    kind: "conference",
    starts: new Date(Date.now() + 86400000).toISOString(),
    guest_limit: 30,
  }),
);
await admin.rpc("configure_package", config).then(ok);
try {
  assert.equal(
    ok(
      await service.rpc("simulate_payment", {
        e,
        buyer: user.id,
        package_key: key,
        quote: 1,
        request_key: randomUUID(),
        outcome: "successful",
      }),
    ),
    "successful",
  );
} finally {
  await admin
    .rpc("configure_package", { ...config, enabled: false, expected_revision: 1 })
    .then(ok);
}
const args = {
  e,
  event_title: key,
  kind: "conference",
  starts: new Date(Date.now() + 86400000).toISOString(),
  guest_limit: count + 4,
  location: "",
  zone: "Africa/Mogadishu",
  language_code: "en",
  deadline: null,
};
try {
  await owner.rpc("update_event", args).then(ok);
  for (const [db, role, role_key, seats] of [
    [gate, "door", "gate", 0],
    [family, "family", "inviter", 4],
  ]) {
    const token = ok(
      await owner.rpc("create_team_invite", {
        e,
        address: accounts.find((a) => a.role === role).email,
        role_key,
        seats,
      }),
    );
    assert.equal(ok(await db.rpc("join_team", { token })), e);
  }
  await owner
    .rpc("save_edition", { e, template: "assembly", version: 1, settings: {}, publish: true })
    .then(ok);

  async function measure(name, requests, operation, parallel = workers) {
    const durations = [];
    let next = 0;
    const begin = performance.now();
    await Promise.all(
      Array.from({ length: parallel }, async () => {
        while (next < requests) {
          const i = next++,
            start = performance.now();
          await operation(i);
          durations.push(performance.now() - start);
        }
      }),
    );
    durations.sort((a, b) => a - b);
    const ms = (p) => Math.round(durations[Math.ceil(requests * p) - 1]);
    console.log(
      JSON.stringify({
        name,
        requests,
        workers: parallel,
        p50_ms: ms(0.5),
        p95_ms: ms(0.95),
        p99_ms: ms(0.99),
        elapsed_ms: Math.round(performance.now() - begin),
      }),
    );
  }
  function name(i) {
    return "Delegate " + String(i).padStart(5, "0");
  }
  await measure(
    "import batches",
    Math.ceil(count / 100),
    async (batch) => {
      const entries = Array.from({ length: Math.min(100, count - batch * 100) }, (_, n) => {
        const i = batch * 100 + n;
        return {
          name: name(i),
          seats: 1,
          contact: "delegate-" + i + "@example.test",
          group_name: "Registration",
        };
      });
      assert.equal(ok(await owner.rpc("import_guests", { e, entries })), entries.length);
    },
    Math.min(workers, 8),
  );
  const allocations = await Promise.all(
    Array.from({ length: 8 }, (_, n) =>
      family.rpc("add_guest", { e, guest_name: "Family " + n, seats: 1 }),
    ),
  );
  assert.equal(allocations.filter((result) => result.error === null).length, 4);

  const guestIds = [];
  for (let start = 0; start < count; start += 200) {
    const page = ok(
      await owner
        .from("guests")
        .select("id,name")
        .eq("event_id", e)
        .like("name", "Delegate %")
        .order("name")
        .range(start, start + 199),
    );
    guestIds.push(...page.map((r) => r.id));
  }
  assert.equal(new Set(guestIds).size, count);
  const admissions = Math.min(count, 750),
    passes = [];
  await measure("issue and accept", admissions, async (n) => {
    const token = ok(await owner.rpc("issue_invitation", { e, g: guestIds[n] }));
    await anon.rpc("respond", { token, attending_count: 1 }).then(ok);
    passes[n] = { token, pass: ok(await anon.rpc("read_invitation", { token })).pass };
  });
  await measure("mixed reads", 900, async (n) => {
    if (n % 3 === 0) {
      const i = n % count,
        rows = ok(await owner.rpc("guest_list", { e, search_term: name(i) }));
      assert.equal(rows[0]?.id, guestIds[i]);
    } else if (n % 3 === 1) {
      const i = n % admissions,
        rows = ok(await gate.rpc("gate_lookup", { e, query_text: name(i) }));
      assert.equal(rows[0]?.guest_id, guestIds[i]);
    } else {
      assert.equal(
        ok(await anon.rpc("read_invitation", { token: passes[n % admissions].token })).guest,
        name(n % admissions),
      );
    }
  });
  await measure("QR admission", admissions, async (n) => {
    const request = { e, g: null, pass: passes[n].pass, seats: 1, operation: randomUUID() };
    assert.equal(ok(await gate.rpc("welcome_guest", request)), 1);
    if (n % 5 === 0) assert.equal(ok(await gate.rpc("welcome_guest", request)), 1);
    if (n % 15 === 0)
      assert.ok((await gate.rpc("welcome_guest", { ...request, operation: randomUUID() })).error);
  });
  const summary = ok(await owner.rpc("event_report_snapshot", { e })).stats;
  assert.equal(summary.invited, count + 4);
  assert.equal(summary.admitted, admissions);
  assert.equal(summary.expected, 0);
  console.log(
    JSON.stringify({
      event: e,
      guests: summary.invited,
      admitted: summary.admitted,
      unexpectedFailures: 0,
    }),
  );
} finally {
  await owner.rpc("change_event_state", { e, new_state: "archived" }).then(ok);
}
