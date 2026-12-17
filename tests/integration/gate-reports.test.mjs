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
    auth: { persistSession: false },
  });
function ok(r) {
  assert.ifError(r.error);
  return r.data;
}
async function login(role) {
  const db = client();
  ok(await db.auth.signInWithPassword(accounts.find((a) => a.role === role)));
  return db;
}

test("gate admission, seating capacity, notifications and report totals match real records", async (t) => {
  const [owner, door, other, family] = await Promise.all(
    ["owner", "door", "other", "family"].map(login),
  );
  const anon = client();
  const create = () =>
    owner.rpc("create_event", {
      event_title: "Gate review " + randomUUID(),
      kind: "dinner",
      starts: "2028-04-01T15:00:00Z",
      guest_limit: 12,
    });
  const e = ok(await create()),
    wrong = ok(await create());
  for (const [role, member, seats] of [
    ["gate", door, 0],
    ["inviter", family, 4],
  ]) {
    const account = accounts.find((a) => a.role === (role === "gate" ? "door" : "family"));
    const token = ok(
      await owner.rpc("create_team_invite", { e, address: account.email, role_key: role, seats }),
    );
    ok(await member.rpc("join_team", { token }));
  }
  const first = ok(await family.rpc("add_guest", { e, guest_name: "Family", seats: 3 }));
  const second = ok(await owner.rpc("add_guest", { e, guest_name: "Friends", seats: 3 }));
  const third = ok(await owner.rpc("add_guest", { e, guest_name: "Colleague", seats: 2 }));
  ok(
    await owner.rpc("save_edition", {
      e,
      template: "olive-table",
      version: 1,
      settings: {},
      publish: true,
    }),
  );
  const token = ok(await family.rpc("issue_invitation", { e, g: first }));
  const secondLink = ok(await owner.rpc("issue_invitation", { e, g: second }));
  ok(await anon.rpc("respond", { token, attending_count: 2 }));
  ok(await anon.rpc("respond", { token, attending_count: 3, extra: 1 }));
  ok(await anon.rpc("respond", { token: secondLink, attending_count: 0 }));
  const pass = ok(await anon.rpc("read_invitation", { token })).pass;
  let operation;

  await t.test("gate lookup is scoped and simultaneous attempts cannot over-admit", async () => {
    const valid = ok(await door.rpc("gate_pass", { e, pass }))[0];
    assert.equal(valid.guest_id, first);
    assert.equal(valid.expected, 3);
    assert.deepEqual(ok(await other.rpc("gate_pass", { e, pass })), []);
    assert.deepEqual(ok(await family.rpc("gate_pass", { e, pass })), []);
    assert.deepEqual(ok(await door.rpc("gate_pass", { e: wrong, pass })), []);
    assert.deepEqual(ok(await door.rpc("gate_pass", { e, pass: "0".repeat(64) })), []);
    assert.ok((await anon.rpc("gate_pass", { e, pass })).error);
    operation = randomUUID();
    const base = { e, g: null, pass, seats: 1, operation };
    for (const r of await Promise.all([
      door.rpc("welcome_guest", base),
      door.rpc("welcome_guest", base),
    ]))
      assert.equal(ok(r), 1);
    const result = await Promise.all(
      Array.from({ length: 4 }, () =>
        door.rpc("welcome_guest", { ...base, operation: randomUUID() }),
      ),
    );
    assert.equal(result.filter((row) => !row.error).length, 2);
    assert.equal(ok(await door.rpc("gate_receipt", { e, operation })), 1);
    assert.equal(ok(await other.rpc("gate_receipt", { e, operation })), null);
    assert.deepEqual(ok(await door.rpc("gate_totals", { e })), [{ welcomed: 3, remaining: 0 }]);
  });

  await t.test(
    "owner corrections append one audit record and receipts survive pass revocation",
    async () => {
      const change = {
        e,
        g: first,
        seats: 1,
        explanation: "One count entered twice",
        operation: randomUUID(),
      };
      assert.ok((await door.rpc("correct_admission", change)).error);
      assert.ok((await owner.rpc("correct_admission", { ...change, seats: 4 })).error);
      for (const r of await Promise.all([
        owner.rpc("correct_admission", change),
        owner.rpc("correct_admission", change),
      ]))
        ok(r);
      const entries = ok(
        await owner.from("admissions").select("quantity,reason").eq("request_id", change.operation),
      );
      assert.deepEqual(entries, [{ quantity: -1, reason: change.explanation }]);
      ok(await family.rpc("revoke_invitation_link", { e, g: first }));
      assert.deepEqual(ok(await door.rpc("gate_pass", { e, pass })), []);
      assert.equal(ok(await door.rpc("gate_receipt", { e, operation })), 1);
      assert.deepEqual(ok(await door.rpc("gate_totals", { e })), [{ welcomed: 2, remaining: 1 }]);
    },
  );

  await t.test(
    "concurrent seating allocations respect capacity and failed moves preserve assignments",
    async () => {
      const table = ok(
        await owner.rpc("save_seating_table", {
          e,
          table_name: "Olive",
          seat_count: 3,
          group_label: "Terrace",
        }),
      );
      const races = await Promise.all(
        [first, second].map((g) => owner.rpc("assign_table", { e, g, t: table })),
      );
      assert.equal(races.filter((r) => !r.error).length, 1);
      const seated = races[0].error ? second : first;
      const spare = ok(
        await owner.rpc("save_seating_table", {
          e,
          table_name: "Cedar",
          seat_count: 2,
          group_label: "Terrace",
        }),
      );
      ok(await owner.rpc("assign_table", { e, g: third, t: spare }));
      assert.ok((await owner.rpc("assign_table", { e, g: third, t: table })).error);
      assert.ok(
        (
          await owner.rpc("save_seating_table", {
            e,
            table_id: table,
            table_name: "Olive",
            seat_count: 2,
          })
        ).error,
      );
      assert.ok((await owner.rpc("remove_seating_table", { e, table_id: table })).error);
      assert.ok((await door.rpc("assign_table", { e, g: third, t: spare })).error);
      const listed = ok(await owner.rpc("seating_list", { e, term: "Terrace" }));
      assert.equal(listed.find((r) => r.guest_id === third).table_id, spare);
      assert.equal(listed.find((r) => r.guest_id === seated).table_id, table);
      assert.equal(ok(await owner.rpc("table_overview", { e, term: "Olive" }))[0].assigned, 3);
      ok(await owner.rpc("assign_table", { e, g: seated }));
      ok(await owner.rpc("remove_seating_table", { e, table_id: table }));
      assert.deepEqual(ok(await other.rpc("table_overview", { e })), []);
      const attention = ok(await owner.rpc("event_attention", { e }))[0];
      assert.deepEqual(attention, { extra_requests: 1, unseated_groups: 1 });
    },
  );

  await t.test(
    "report and history match source records, including corrections and removed guests",
    async () => {
      ok(await family.rpc("revoke_guest", { e, g: first }));
      const report = ok(await owner.rpc("event_report_snapshot", { e }));
      const guests = ok(
        await owner
          .from("guests")
          .select("permitted,reply,attending,admitted,revoked_at,inviter_id")
          .eq("event_id", e),
      );
      const active = guests.filter((row) => !row.revoked_at),
        sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
      assert.deepEqual(report.stats, {
        capacity: 12,
        allocated: 9,
        remaining: 3,
        invited: sum(active, "permitted"),
        confirmed: sum(active, "attending"),
        declined: sum(
          active.filter((row) => row.reply === "declined"),
          "permitted",
        ),
        admitted: sum(guests, "admitted"),
        expected: 0,
      });
      const ledger = ok(await owner.from("admissions").select("quantity").eq("event_id", e));
      assert.equal(sum(report.details.arrivals, "admitted"), sum(ledger, "quantity"));
      assert.equal(sum(report.details.arrivals, "welcomed"), 3);
      assert.equal(sum(report.details.arrivals, "corrected"), 1);
      assert.equal(sum(report.details.replies, "accepted"), 2);
      assert.equal(sum(report.details.replies, "declined"), 1);
      assert.equal(report.details.inviters.find((row) => row.inviter_id !== null).admitted, 2);
      const actions = ok(await owner.from("activity").select("action").eq("event_id", e));
      assert.equal(actions.filter((row) => row.action === "admission_corrected").length, 1);
      assert.ok(actions.some((row) => row.action === "table_removed"));
      assert.ok((await door.rpc("event_report_snapshot", { e })).error);
      assert.deepEqual(ok(await door.from("activity").select("action").eq("event_id", e)), []);
    },
  );
});
