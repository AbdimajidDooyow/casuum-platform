import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.equal(
  endpoint,
  "http://127.0.0.1:57421",
  "This suite is restricted to the local Casuum stack.",
);
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const accounts = JSON.parse(readFileSync(".casuum-local/accounts.json", "utf8"));
const client = () =>
  createClient(endpoint, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
async function as(role) {
  const db = client();
  const account = accounts.find((row) => row.role === role);
  const { error } = await db.auth.signInWithPassword({
    email: account.email,
    password: account.password,
  });
  assert.ifError(error);
  return db;
}
function success(result) {
  assert.ifError(result.error);
  return result.data;
}
function denied(result) {
  assert.ok(result.error, "Expected the operation to be refused");
}
test("real sessions, event isolation, reserved seats, guest replies and concurrent admission", async (t) => {
  const [owner, other, family, door] = await Promise.all(
    ["owner", "other", "family", "door"].map(as),
  );
  const guest = client();
  const e = success(
    await owner.rpc("create_event", {
      event_title: "Integration " + randomUUID(),
      kind: "dinner",
      starts: new Date(Date.now() + 86400000).toISOString(),
      guest_limit: 6,
    }),
  );
  await t.test("only the owner sees the new draft", async () => {
    assert.equal(success(await owner.from("events").select("id").eq("id", e)).length, 1);
    assert.deepEqual(success(await other.from("events").select("id").eq("id", e)), []);
    denied(await guest.from("events").select("id"));
    denied(await other.rpc("add_guest", { e, guest_name: "Unassigned", seats: 1 }));
    denied(await owner.from("events").update({ entitlement_limit: 100000 }).eq("id", e));
    denied(
      await other.storage
        .from("invitation-assets")
        .upload(e + "/test.png", new Uint8Array([1]), { contentType: "image/png" }),
    );
  });
  for (const [role, access, seats, db] of [
    ["family", "inviter", 3, family],
    ["door", "gate", 0, door],
  ]) {
    const token = success(
      await owner.rpc("create_team_invite", {
        e,
        address: accounts.find((a) => a.role === role).email,
        role_key: access,
        seats,
      }),
    );
    denied(await other.rpc("join_team", { token }));
    assert.equal(success(await db.rpc("join_team", { token })), e);
  }
  let g;
  await t.test("concurrent writes respect reserved capacity and inviter limits", async () => {
    const adds = await Promise.all(
      Array.from({ length: 9 }, (_, i) =>
        owner.rpc("add_guest", { e, guest_name: "Household " + i, seats: 1 }),
      ),
    );
    assert.equal(adds.filter((r) => !r.error).length, 3);
    const claimed = await Promise.all(
      [1, 2].map((i) => family.rpc("add_guest", { e, guest_name: "Family " + i, seats: 3 })),
    );
    assert.equal(claimed.filter((r) => !r.error).length, 1);
    g = claimed.find((r) => !r.error).data;
    assert.equal(success(await family.from("guests").select("id").eq("event_id", e)).length, 1);
    assert.deepEqual(success(await door.from("guests").select("contact").eq("event_id", e)), []);
    denied(
      await owner.rpc("change_allowance", {
        e,
        member: accounts.find((a) => a.role === "family").id,
        seats: 2,
      }),
    );
  });
  let pass, token;
  await t.test("publication, replacement and account-free responses", async () => {
    denied(await family.rpc("issue_invitation", { e, g }));
    success(
      await owner.rpc("save_edition", {
        e,
        template: "garden-letter",
        version: 1,
        settings: { headline: "Dinner together" },
        publish: true,
      }),
    );
    const old = success(await family.rpc("issue_invitation", { e, g }));
    token = success(await family.rpc("issue_invitation", { e, g }));
    assert.equal(success(await guest.rpc("read_invitation", { token: old })), null);
    denied(await guest.rpc("respond", { token, attending_count: 4 }));
    success(await guest.rpc("respond", { token, attending_count: 3 }));
    success(
      await owner.rpc("save_edition", {
        e,
        template: "olive-table",
        version: 1,
        settings: { headline: "Next edition" },
        publish: true,
      }),
    );
    assert.equal(
      success(await guest.rpc("read_invitation", { token })).edition.template,
      "garden-letter",
    );
    pass = success(await guest.rpc("read_invitation", { token })).pass;
    assert.match(pass, /^[a-f0-9]{64}$/);
    assert.notEqual(pass, token);
  });
  await t.test("partial, simultaneous and repeated admission requests", async () => {
    const operation = randomUUID();
    const scan = { e, g: null, pass, seats: 1, operation };
    denied(await other.rpc("welcome_guest", scan));
    for (const r of await Promise.all([
      door.rpc("welcome_guest", scan),
      door.rpc("welcome_guest", scan),
    ]))
      assert.equal(success(r), 1);
    denied(await door.rpc("welcome_guest", { ...scan, seats: 2 }));
    const scans = await Promise.all(
      Array.from({ length: 10 }, () =>
        door.rpc("welcome_guest", { ...scan, operation: randomUUID() }),
      ),
    );
    assert.equal(scans.filter((r) => !r.error).length, 2);
    const report = success(await owner.rpc("event_report", { e }));
    assert.equal(report.admitted, 3);
    assert.equal(report.expected, 0);
    denied(
      await door.rpc("correct_admission", {
        e,
        g,
        seats: 1,
        explanation: "Count correction",
        operation: randomUUID(),
      }),
    );
    success(
      await owner.rpc("correct_admission", {
        e,
        g,
        seats: 1,
        explanation: "Count correction",
        operation: randomUUID(),
      }),
    );
  });
  await t.test("guest-list history, credential state, and scoped editing", async () => {
    const lookup = { e, search_term: "Family", reply_filter: "accepted" };
    const visible = success(await family.rpc("guest_list", lookup));
    assert.equal(visible.length, 1);
    assert.equal(visible[0].invitation_status, "issued");
    assert.equal(visible[0].admitted, 2);
    assert.deepEqual(success(await door.rpc("guest_list", lookup)), []);
    assert.deepEqual(success(await other.rpc("guest_list", lookup)), []);
    denied(await guest.rpc("guest_list", lookup));
    const edit = {
      e,
      g,
      guest_name: "Updated household",
      seats: 3,
      contact_detail: "house@example.test",
      group_label: "Family",
    };
    denied(await other.rpc("edit_guest", edit));
    denied(await family.rpc("edit_guest", { ...edit, seats: 1 }));
    success(await family.rpc("edit_guest", edit));
    assert.equal(
      success(await owner.rpc("guest_list", { e, search_term: "house@example.test" }))[0].name,
      edit.guest_name,
    );
    success(await family.rpc("revoke_invitation_link", { e, g }));
    assert.equal(success(await guest.rpc("read_invitation", { token })), null);
    assert.equal(success(await family.rpc("guest_list", lookup))[0].invitation_status, "revoked");
    token = success(await family.rpc("issue_invitation", { e, g }));
    assert.equal(success(await family.rpc("guest_list", lookup))[0].invitation_status, "issued");
    success(await family.rpc("revoke_guest", { e, g }));
    const removed = success(await owner.rpc("guest_list", { e, removed: true }));
    assert.equal(removed.length, 1);
    assert.equal(removed[0].admitted, 2);
    assert.equal(removed[0].reply, "accepted");
    assert.equal(removed[0].invitation_status, "revoked");
    assert.deepEqual(success(await family.rpc("guest_list", lookup)), []);
    assert.equal(success(await guest.rpc("read_invitation", { token })), null);
    denied(await door.rpc("welcome_guest", { e, g, seats: 1, operation: randomUUID() }));
    assert.equal(success(await owner.rpc("event_report", { e })).admitted, 2);
  });
});
