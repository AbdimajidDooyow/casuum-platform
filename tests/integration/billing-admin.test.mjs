import { test, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.equal(url, "http://127.0.0.1:57421");
const accounts = JSON.parse(readFileSync(".casuum-local/accounts.json", "utf8"));
const account = (role) => accounts.find((a) => a.role === role);
const client = (key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) =>
  createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const service = client(process.env.SUPABASE_SECRET_KEY),
  anon = client();
const ok = (result) => {
  assert.ifError(result.error);
  return result.data;
};
const denied = (result) => assert.ok(result.error, "Operation should have been denied");
let owner, other, admin;
before(async () => {
  [owner, other, admin] = await Promise.all(
    ["owner", "other", "admin"].map(async (role) => {
      const db = client(),
        { email, password } = account(role);
      ok(await db.auth.signInWithPassword({ email, password }));
      return db;
    }),
  );
});
async function event(db = owner) {
  return ok(
    await db.rpc("create_event", {
      event_title: "Billing " + randomUUID(),
      kind: "other",
      guest_limit: 10,
      starts: new Date(Date.now() + 86400000).toISOString(),
    }),
  );
}
async function terms(e) {
  return ok(
    await owner
      .from("events")
      .select("entitlement_limit,package_name,package_id,capacity,package_source")
      .eq("id", e)
      .single(),
  );
}
async function offer() {
  return ok(await owner.from("packages").select("*").eq("id", "local-gathering").single());
}
async function begin(e) {
  const p = await offer();
  return {
    e,
    package_key: p.id,
    buyer: account("owner").id,
    quote: p.revision,
    request_key: randomUUID(),
    outcome: "pending",
  };
}
const simulate = (params, outcome = params.outcome) =>
  service.rpc("simulate_payment", { ...params, outcome });
const ledger = (db, id) =>
  db.from("payment_transactions").select("status").eq("payment_id", id).order("id");
test("only the local service can simulate, with a current quote for the actual owner", async () => {
  const e = await event(),
    request = await begin(e),
    initial = await terms(e);
  for (const db of [anon, owner, other, admin])
    denied(await db.rpc("simulate_payment", { ...request, outcome: "successful" }));
  denied(await simulate({ ...request, buyer: account("other").id }, "successful"));
  denied(await simulate({ ...request, quote: 0 }, "successful"));
  denied(await simulate(request, "approved"));
  denied(await owner.from("payments").insert({ event_id: e, status: "successful" }));
  denied(await owner.from("events").update({ seating: false }).eq("id", e));
  denied(
    await owner.rpc("submit_payment", {
      e,
      package_key: request.package_key,
      receipt: "SIM-" + randomUUID(),
    }),
  );
  assert.deepEqual(await terms(e), initial);
});
test("failed and canceled attempts, retries and a pending payment are recorded without activation", async () => {
  const e = await event(),
    initial = await terms(e);
  for (const status of ["failed", "canceled", "pending"]) {
    const request = await begin(e);
    for (const result of await Promise.all([simulate(request, status), simulate(request, status)]))
      assert.equal(ok(result), status);
    const row = ok(
      await owner.from("payments").select("*").eq("request_id", request.request_key).single(),
    );
    assert.equal(row.provider, "simulated");
    assert.equal(row.status, status);
    assert.deepEqual(
      ok(await ledger(owner, row.id)).map((x) => x.status),
      status === "pending" ? ["pending"] : ["pending", status],
    );
    assert.deepEqual(ok(await ledger(other, row.id)), []);
    denied(await admin.rpc("review_payment", { payment: row.id, approve: true }));
    denied(await admin.from("payments").update({ status: "approved" }).eq("id", row.id));
    denied(await owner.from("payment_transactions").delete().eq("payment_id", row.id));
    if (status !== "pending") denied(await simulate(request, "successful"));
    else {
      denied(await simulate(await begin(e), "successful"));
      denied(
        await owner.rpc("submit_payment", {
          e,
          package_key: request.package_key,
          receipt: randomUUID(),
        }),
      );
      ok(await simulate(request, "canceled"));
    }
    assert.deepEqual(await terms(e), initial);
  }
});
test("a frozen quote survives a price change, concurrent confirmations grant exactly one upgrade", async () => {
  const e = await event(),
    key = "qa-" + randomUUID();
  const config = {
    package_key: key,
    label: "Private gathering",
    limit_count: 175,
    price_minor: 1251,
    iso_currency: "USD",
    enabled: true,
    include_seating: true,
    include_import: true,
    expected_revision: 0,
  };
  denied(await owner.rpc("configure_package", config));
  ok(await admin.rpc("configure_package", config));
  const request = { ...(await begin(e)), package_key: key, quote: 1 };
  try {
    ok(await simulate(request));
    ok(
      await admin.rpc("configure_package", {
        ...config,
        expected_revision: 1,
        price_minor: 5500,
        limit_count: 200,
        include_import: false,
        enabled: false,
      }),
    );
    denied(await admin.rpc("configure_package", { ...config, expected_revision: 1 }));
    for (const r of await Promise.all(
      Array.from({ length: 8 }, () => simulate(request, "successful")),
    ))
      assert.equal(ok(r), "successful");
    denied(await simulate(request, "failed"));
    const updated = await terms(e);
    assert.equal(updated.entitlement_limit, 175);
    assert.equal(updated.capacity, 10);
    assert.equal(updated.package_source, "simulated");
    const row = ok(await owner.from("payments").select("*").eq("event_id", e).single());
    assert.equal(row.amount_minor, 1251);
    assert.equal(row.currency, "USD");
    assert.deepEqual(
      ok(await ledger(admin, row.id)).map((x) => x.status),
      ["pending", "successful"],
    );
    assert.equal(
      ok(
        await owner
          .from("activity")
          .select("id")
          .eq("event_id", e)
          .eq("action", "payment_successful"),
      ).length,
      1,
    );
    const update = {
      e,
      event_title: "Updated",
      kind: "other",
      starts: new Date(Date.now() + 86400000).toISOString(),
      location: "",
      zone: "Africa/Mogadishu",
      language_code: "en",
      deadline: null,
    };
    denied(await owner.rpc("update_event", { ...update, guest_limit: 176 }));
    ok(await owner.rpc("update_event", { ...update, guest_limit: 175 }));
  } finally {
    const current = ok(
      await admin.from("packages").select("revision,active").eq("id", key).single(),
    );
    if (current.active)
      ok(
        await admin.rpc("configure_package", {
          ...config,
          enabled: false,
          expected_revision: current.revision,
        }),
      );
  }
});
test("administrator directories, operational counts, audit records and protected accounts are private", async () => {
  for (const [rpc, params] of [
    ["admin_people", { term: "", page_start: 0 }],
    ["admin_events", { term: "", page_start: 0 }],
    ["admin_support", { open_only: false, page_start: 0 }],
    ["admin_history_page", { page_start: 0 }],
    ["admin_queue", {}],
  ]) {
    denied(await anon.rpc(rpc, params));
    assert.deepEqual(ok(await owner.rpc(rpc, params)), []);
    const records = ok(await admin.rpc(rpc, params));
    if (rpc !== "admin_support") assert.ok(records.length > 0);
  }
  denied(await anon.rpc("platform_access"));
  assert.equal(ok(await owner.rpc("platform_access")), false);
  const reviewer = account("admin");
  const profile = ok(await admin.rpc("admin_people", { term: reviewer.email, page_start: 0 }))[0];
  assert.equal(profile.protected, true);
  denied(await admin.rpc("admin_account_status", { subject_id: reviewer.id, suspend: true }));
  denied(await other.rpc("admin_account_status", { subject_id: reviewer.id, suspend: false }));
  denied(
    await owner.rpc("set_template_available", { template: "garden-letter", enabled_value: false }),
  );
  denied(await owner.from("packages").update({ active: false }).eq("id", "starter"));
  denied(await admin.from("packages").update({ amount_minor: 0 }).eq("id", "local-gathering"));
  denied(await owner.rpc("admin_restore_event", { e: await event() }));
  denied(
    await owner
      .from("template_availability")
      .insert({ template_key: "private-test", enabled: false }),
  );
  denied(await anon.from("payment_transactions").select("id"));
});
test("only one of two concurrent purchase attempts can open, and withdrawal cannot race approval twice", async () => {
  const e = await event(),
    p = await offer();
  const submit = () =>
    owner.rpc("submit_payment", { e, receipt: randomUUID(), package_key: p.id, quote: p.revision });
  const attempts = await Promise.all([submit(), submit()]);
  assert.equal(attempts.filter((x) => x.error === null).length, 1);
  const payment = attempts.find((x) => !x.error).data;
  denied(await other.rpc("withdraw_receipt", { e, payment }));
  const results = await Promise.all([
    admin.rpc("review_payment", { payment, approve: true }),
    owner.rpc("withdraw_receipt", { e, payment }),
  ]);
  assert.equal(results.filter((r) => !r.error).length, 1);
  const history = ok(await ledger(owner, payment));
  assert.equal(history.length, 2);
  assert.equal(
    (await terms(e)).entitlement_limit,
    history[1].status === "approved" ? p.guest_limit : 30,
  );
});

test("manual receipts need independent review and cannot be reused or changed after rejection", async () => {
  const e = await event(),
    receipt = randomUUID(),
    package_key = (await offer()).id,
    args = { e, receipt, package_key };
  denied(await other.rpc("submit_payment", args));
  const payment = ok(await owner.rpc("submit_payment", args));
  denied(await owner.rpc("review_payment", { payment, approve: true }));
  ok(await admin.rpc("review_payment", { payment, approve: false }));
  denied(await admin.rpc("review_payment", { payment, approve: true }));
  denied(
    await owner.rpc("submit_payment", { ...args, receipt: " " + receipt.toUpperCase() + " " }),
  );
  assert.deepEqual(
    ok(await ledger(owner, payment)).map((x) => x.status),
    ["pending", "rejected"],
  );
  assert.equal((await terms(e)).package_source, "starter");
  const adminEvent = await event(admin);
  const own = ok(
    await admin.rpc("submit_payment", { ...args, e: adminEvent, receipt: randomUUID() }),
  );
  denied(await admin.rpc("review_payment", { payment: own, approve: true }));
  ok(await admin.rpc("withdraw_receipt", { e: adminEvent, payment: own }));
  assert.equal(
    ok(await admin.rpc("admin_history_page", { page_start: 0 })).filter(
      (x) => x.subject === payment && x.action === "payment_rejected",
    ).length,
    1,
  );
});
