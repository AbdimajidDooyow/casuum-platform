import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.equal(url, "http://127.0.0.1:57421");
const accounts = JSON.parse(readFileSync(".casuum-local/accounts.json", "utf8"));
const client = () =>
  createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
async function login(role) {
  const db = client(),
    { email, password } = accounts.find((a) => a.role === role);
  assert.ifError((await db.auth.signInWithPassword({ email, password })).error);
  return db;
}
function ok(r) {
  assert.ifError(r.error);
  return r.data;
}
test("payment review, seating, reports, and support use real permissions", async () => {
  const [owner, other, admin] = await Promise.all(["owner", "other", "admin"].map(login));
  const e = ok(
    await owner.rpc("create_event", {
      event_title: "Support test " + randomUUID(),
      kind: "other",
      starts: new Date(Date.now() + 86400000).toISOString(),
      guest_limit: 8,
    }),
  );
  const receipt = randomUUID();
  const pay = ok(await owner.rpc("submit_payment", { e, package_key: "local-gathering", receipt }));
  assert.ok(
    (await owner.rpc("submit_payment", { e, package_key: "local-gathering", receipt })).error,
  );
  assert.ok((await owner.rpc("review_payment", { payment: pay, approve: true })).error);
  for (const r of await Promise.all(
    [1, 2].map(() => admin.rpc("review_payment", { payment: pay, approve: true })),
  ))
    ok(r);
  assert.equal(
    ok(await owner.from("events").select("entitlement_limit").eq("id", e).single())
      .entitlement_limit,
    120,
  );
  assert.deepEqual(ok(await other.from("payments").select("id").eq("id", pay)), []);
  const g = ok(await owner.rpc("add_guest", { e, guest_name: "Household", seats: 2 })),
    table = ok(await owner.rpc("add_seating_table", { e, table_name: "Family", seat_count: 2 }));
  ok(await owner.rpc("assign_table", { e, g, t: table }));
  const h = ok(await owner.rpc("add_guest", { e, guest_name: "Friend", seats: 1 }));
  assert.ok((await owner.rpc("assign_table", { e, g: h, t: table })).error);
  assert.equal(
    ok(await owner.rpc("seating_list", { e, term: "Household" }))[0].table_name,
    "Family",
  );
  assert.ok((await other.rpc("attendance_breakdown", { e })).error);
  assert.equal(ok(await owner.rpc("attendance_breakdown", { e })).inviters[0].invited, 3);
  assert.ok((await other.rpc("admin_archive_event", { e })).error);
  assert.deepEqual(ok(await other.rpc("admin_people", { term: "", page_start: 0 })), []);
  const dedicated = client(),
    root = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } }),
    email = randomUUID() + "@example.test",
    password = randomUUID();
  const user = ok(await root.auth.admin.createUser({ email, password, email_confirm: true })).user;
  ok(await dedicated.auth.signInWithPassword({ email, password }));
  ok(await dedicated.rpc("request_help", { body: "Question about my event" }));
  const ticket = ok(await dedicated.from("support_requests").select("id").single()).id;
  assert.ok((await other.rpc("answer_help", { ticket, answer: "No" })).error);
  ok(await admin.rpc("answer_help", { ticket, answer: "Answered by the local reviewer" }));
  assert.match(
    ok(await dedicated.from("support_requests").select("response").single()).response,
    /reviewer/,
  );
  ok(await admin.rpc("admin_account_status", { subject_id: user.id, suspend: true }));
  assert.ok((await dedicated.from("profiles").select("id")).error);
  ok(await admin.rpc("admin_account_status", { subject_id: user.id, suspend: false }));
  ok(await dedicated.from("profiles").select("id"));
  ok(await admin.rpc("admin_archive_event", { e }));
});
