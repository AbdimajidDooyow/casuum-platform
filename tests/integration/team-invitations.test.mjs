import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.equal(url, "http://127.0.0.1:57421");
const accounts = JSON.parse(readFileSync(".casuum-local/accounts.json", "utf8"));
const api = (key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) =>
  createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
function ok(result) {
  assert.ifError(result.error);
  return result.data;
}
async function login(account) {
  const db = api();
  ok(await db.auth.signInWithPassword(account));
  return db;
}
function denied(result) {
  assert.ok(result.error);
}
const person = (role) => accounts.find((a) => a.role === role);

test("team invitations, transfers, guest links, and replies use event-scoped permissions", async (t) => {
  const [owner, family, other, door, admin] = await Promise.all(
    ["owner", "family", "other", "door", "admin"].map((role) => login(person(role))),
  );
  const publicGuest = api(),
    service = api(process.env.SUPABASE_SECRET_KEY);
  const coAccount = { email: randomUUID() + "@example.test", password: randomUUID() };
  ok(await service.auth.admin.createUser({ ...coAccount, email_confirm: true }));
  const co = await login(coAccount);
  const e = ok(
    await owner.rpc("create_event", {
      event_title: "Phase verification " + randomUUID(),
      kind: "dinner",
      starts: new Date(Date.now() + 86400000).toISOString(),
      guest_limit: 8,
      location: "Private venue",
    }),
  );
  const invite = (address, role_key, seats) =>
    owner.rpc("create_team_invite", { e, address, role_key, seats });
  let guestId, token, pass;

  await t.test(
    "codes are email-bound, single-use, replaceable, and assign every event role",
    async () => {
      const obsolete = ok(await invite(person("family").email, "inviter", 4));
      const code = ok(await invite(person("family").email, "inviter", 4));
      denied(await other.rpc("join_team", { token: code }));
      denied(await family.rpc("join_team", { token: obsolete }));
      const joins = await Promise.all([
        family.rpc("join_team", { token: code }),
        family.rpc("join_team", { token: code }),
      ]);
      assert.equal(joins.filter((r) => !r.error).length, 1);
      for (const [member, account, role, seats] of [
        [other, person("other"), "inviter", 2],
        [door, person("door"), "gate", 0],
        [co, coAccount, "co_organizer", 0],
      ]) {
        const invitation = ok(await invite(account.email, role, seats));
        assert.equal(ok(await member.rpc("join_team", { token: invitation })), e);
        assert.equal(ok(await member.rpc("event_role", { e })), role);
      }
      assert.equal(ok(await owner.rpc("event_role", { e })), "owner");
      assert.equal(ok(await admin.rpc("platform_access")), true);
      assert.equal(ok(await admin.rpc("event_role", { e })), null);
      denied(
        await co.rpc("create_team_invite", {
          e,
          address: "unassigned@example.test",
          role_key: "gate",
          seats: 0,
        }),
      );
    },
  );

  await t.test("transfers and writes compete under one event lock", async () => {
    const transfer = {
      e,
      source_member: person("family").id,
      target_member: person("other").id,
      seats: 1,
    };
    denied(await family.rpc("transfer_allowance", transfer));
    ok(await owner.rpc("transfer_allowance", transfer));
    const roster = ok(await family.rpc("team_roster", { e }));
    assert.deepEqual(
      roster.map((v) => v.allowance),
      [3],
    );
    guestId = ok(await family.rpc("add_guest", { e, guest_name: "Private family", seats: 2 }));
    const competing = await Promise.all([
      family.rpc("add_guest", { e, guest_name: "Family overflow", seats: 1 }),
      owner.rpc("transfer_allowance", transfer),
    ]);
    assert.equal(competing.filter((r) => !r.error).length, 1);
    if (competing[0].data) ok(await family.rpc("revoke_guest", { e, g: competing[0].data }));
    else
      ok(
        await owner.rpc("transfer_allowance", {
          ...transfer,
          source_member: transfer.target_member,
          target_member: transfer.source_member,
        }),
      );
    assert.equal(ok(await family.rpc("team_roster", { e }))[0].used, 2);
    assert.deepEqual(ok(await other.rpc("guest_list", { e })), []);
    assert.deepEqual(ok(await door.rpc("guest_list", { e })), []);
    denied(await other.rpc("issue_invitation", { e, g: guestId }));
  });

  await t.test("the guest view is private and records an open once for each link", async () => {
    const asset = e + "/" + randomUUID() + ".webp";
    ok(
      await service.storage
        .from("invitation-assets")
        .upload(asset, new Uint8Array([1, 2, 3]), { contentType: "image/webp" }),
    );
    ok(
      await co.rpc("save_edition", {
        e,
        template: "garden-letter",
        version: 1,
        settings: { showVenue: false, asset },
        publish: true,
      }),
    );
    token = ok(await family.rpc("issue_invitation", { e, g: guestId }));
    const view = ok(await publicGuest.rpc("read_invitation", { token }));
    assert.equal(view.venue, "");
    assert.equal(view.guest, "Private family");
    assert.equal(view.has_photo, true);
    assert.equal(view.edition.design.asset, undefined);
    denied(await publicGuest.rpc("invitation_photo", { token }));
    assert.equal(ok(await service.rpc("invitation_photo", { token })), asset);
    assert.equal(ok(await publicGuest.rpc("read_invitation", { token: "0".repeat(64) })), null);
    const hits = await Promise.all(
      Array.from({ length: 5 }, () => publicGuest.rpc("record_invitation_open", { token })),
    );
    assert.equal(hits.filter((r) => ok(r)).length, 1);
    assert.equal(ok(await family.rpc("guest_list", { e }))[0].invitation_status, "opened");
  });

  await t.test(
    "replies, extra-place decisions, and deadlines respect capacity and access",
    async () => {
      ok(await publicGuest.rpc("respond", { token, attending_count: 0 }));
      assert.equal(ok(await owner.rpc("guest_reply_summary", { e }))[0].declined, 2);
      denied(await publicGuest.rpc("respond", { token, attending_count: 3 }));
      denied(await publicGuest.rpc("respond", { token, attending_count: 1, extra: 101 }));
      ok(await publicGuest.rpc("respond", { token, attending_count: 2, extra: 1 }));
      assert.equal(ok(await owner.rpc("guest_reply_summary", { e }))[0].requests, 1);
      const review = { e, g: guestId, approve: true, expected_count: 1 };
      denied(await family.rpc("review_extra_request", review));
      denied(await co.rpc("review_extra_request", { ...review, expected_count: 2 }));
      const reviews = await Promise.all([
        co.rpc("review_extra_request", review),
        owner.rpc("review_extra_request", review),
      ]);
      assert.equal(reviews.filter((r) => !r.error).length, 1);
      const approved = ok(await publicGuest.rpc("read_invitation", { token }));
      assert.equal(approved.extra_decision, "approved");
      assert.equal(approved.permitted, 3);
      ok(await publicGuest.rpc("respond", { token, attending_count: 3, extra: 1 }));
      denied(await owner.rpc("review_extra_request", review));
      ok(await co.rpc("review_extra_request", { ...review, approve: false }));
      assert.equal(
        ok(await publicGuest.rpc("read_invitation", { token })).extra_decision,
        "declined",
      );
      assert.equal(ok(await family.rpc("guest_reply_summary", { e }))[0].coming, 3);
      assert.equal(ok(await other.rpc("guest_reply_summary", { e }))[0].coming, 0);
      assert.equal(ok(await owner.rpc("guest_reply_summary", { e }))[0].requests, 0);
      const ownerGuest = ok(
        await owner.rpc("add_guest", { e, guest_name: "Owner household", seats: 2 }),
      );
      const ownerLink = ok(await owner.rpc("issue_invitation", { e, g: ownerGuest }));
      ok(await publicGuest.rpc("respond", { token: ownerLink, attending_count: 2, extra: 1 }));
      denied(
        await co.rpc("review_extra_request", {
          e,
          g: ownerGuest,
          approve: true,
          expected_count: 1,
        }),
      );
      assert.equal(ok(await publicGuest.rpc("read_invitation", { token: ownerLink })).requested, 1);
      ok(
        await co.rpc("review_extra_request", {
          e,
          g: ownerGuest,
          approve: false,
          expected_count: 1,
        }),
      );
      pass = ok(await publicGuest.rpc("read_invitation", { token })).pass;
      ok(
        await owner.rpc("set_reply_deadline", {
          e,
          deadline: new Date(Date.now() - 60000).toISOString(),
        }),
      );
      denied(await publicGuest.rpc("respond", { token, attending_count: 0 }));
    },
  );

  await t.test("revoking credentials or team access takes effect immediately", async () => {
    ok(await family.rpc("revoke_invitation_link", { e, g: guestId }));
    assert.equal(ok(await publicGuest.rpc("read_invitation", { token })), null);
    assert.equal(ok(await service.rpc("invitation_photo", { token })), null);
    denied(
      await door.rpc("welcome_guest", { e, g: null, pass, seats: 1, operation: randomUUID() }),
    );
    const replacement = ok(await family.rpc("issue_invitation", { e, g: guestId }));
    assert.notEqual(replacement, token);
    assert.equal(
      ok(await publicGuest.rpc("read_invitation", { token: replacement })).guest,
      "Private family",
    );
    ok(
      await owner.rpc("change_allowance", {
        e,
        member: person("family").id,
        seats: 0,
        enabled: false,
      }),
    );
    assert.deepEqual(ok(await family.rpc("guest_list", { e })), []);
    denied(await family.rpc("issue_invitation", { e, g: guestId }));
    ok(await owner.rpc("change_event_state", { e, new_state: "archived" }));
    assert.equal(ok(await publicGuest.rpc("read_invitation", { token: replacement })), null);
  });
});
