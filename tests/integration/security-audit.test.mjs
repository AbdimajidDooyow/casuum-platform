import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.equal(url, "http://127.0.0.1:57421");
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const fixtures = JSON.parse(readFileSync(".casuum-local/accounts.json", "utf8"));
const client = (key = publicKey) =>
  createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const anon = client(),
  service = client(process.env.SUPABASE_SECRET_KEY);
const ok = ({ data, error }) => {
  assert.ifError(error);
  return data;
};
const denied = ({ error }) => assert.ok(error);
async function login(role) {
  const db = client();
  await db.auth.signInWithPassword(fixtures.find((a) => a.role === role)).then(ok);
  return db;
}
async function event(owner) {
  return owner
    .rpc("create_event", {
      event_title: "Security audit " + randomUUID(),
      kind: "dinner",
      starts: new Date(Date.now() + 86400000).toISOString(),
      guest_limit: 12,
    })
    .then(ok);
}
async function addAndIssue(owner, e, name) {
  const g = ok(await owner.rpc("add_guest", { e, guest_name: name, seats: 2 }));
  const token = ok(await owner.rpc("issue_invitation", { e, g }));
  return { g, token };
}

test("studio edits are serialized and gallery slots stay pinned, private and revocable", async () => {
  const [owner, other] = await Promise.all(["owner", "other"].map(login));
  const e = await event(owner);
  const path = e + "/" + randomUUID() + ".webp";
  const image = await (
    await import("sharp")
  )
    .default({ create: { width: 4, height: 4, channels: 3, background: "#ffeedd" } })
    .webp()
    .toBuffer();
  ok(
    await service.storage
      .from("invitation-assets")
      .upload(path, image, { contentType: "image/webp" }),
  );
  const draft = {
    e,
    template: "garden-letter",
    settings: { board: { version: 2, paper: "#ffffff", layers: [] }, gallery: [path] },
    publish: true,
    expected: 0,
  };
  denied(await other.rpc("save_studio", draft));
  denied(await anon.rpc("save_studio", draft));
  denied(await other.rpc("save_studio", { ...draft, e: await event(other) }));
  const race = await Promise.all([
    owner.rpc("save_studio", draft),
    owner.rpc("save_studio", draft),
  ]);
  assert.deepEqual(race.map(ok).sort(), [-1, 1]);
  const { token, g } = await addAndIssue(owner, e, "Gallery");
  assert.equal(ok(await owner.rpc("save_studio", { ...draft, settings: {}, expected: 1 })), 2);
  const read = ok(await anon.rpc("read_invitation", { token }));
  assert.equal(read.gallery_count, 1);
  assert.equal(read.edition.design.board.version, 2);
  assert.ok(!JSON.stringify(read).includes(path));
  denied(await anon.rpc("gallery_photo", { token, slot: 0 }));
  assert.equal(ok(await service.rpc("gallery_photo", { token, slot: 0 })), path);
  assert.equal(ok(await service.rpc("gallery_photo", { token, slot: 1 })), null);
  ok(await owner.rpc("revoke_invitation_link", { e, g }));
  assert.equal(ok(await service.rpc("gallery_photo", { token, slot: 0 })), null);
});

test("admission retries must match the original pass, method, event, user and count", async () => {
  const [owner, other, door] = await Promise.all(["owner", "other", "door"].map(login));
  const e = await event(owner),
    foreign = await event(other);
  await owner
    .rpc("save_edition", { e, template: "garden-letter", version: 1, settings: {}, publish: true })
    .then(ok);
  const [{ g, token }, second] = await Promise.all([
    addAndIssue(owner, e, "First party"),
    addAndIssue(owner, e, "Second party"),
  ]);
  for (const key of [token, second.token])
    await anon.rpc("respond", { token: key, attending_count: 2 }).then(ok);
  const { pass } = ok(await anon.rpc("read_invitation", { token }));
  const otherPass = ok(await anon.rpc("read_invitation", { token: second.token })).pass;
  const invite = ok(
    await owner.rpc("create_team_invite", {
      e,
      address: fixtures.find((a) => a.role === "door").email,
      role_key: "gate",
      seats: 0,
    }),
  );
  await door.rpc("join_team", { token: invite }).then(ok);
  const request = { e, g: null, pass, seats: 1, operation: randomUUID() };
  for (const r of await Promise.all([
    door.rpc("welcome_guest", request),
    door.rpc("welcome_guest", request),
  ]))
    assert.equal(ok(r), 1);
  for (const altered of [{ pass: otherPass }, { g, pass: null }, { seats: 2 }, { e: foreign }]) {
    denied(await door.rpc("welcome_guest", { ...request, ...altered }));
  }
  denied(await owner.rpc("welcome_guest", request));
  await owner.rpc("revoke_invitation_link", { e, g }).then(ok);
  assert.equal(ok(await door.rpc("welcome_guest", request)), 1);
  denied(await door.rpc("welcome_guest", { ...request, operation: randomUUID() }));
  assert.equal(ok(await owner.rpc("event_report", { e })).admitted, 1);
});

test("owner and member event lists, guest search and row access stay within their authority", async () => {
  const [owner, other, admin] = await Promise.all(["owner", "other", "admin"].map(login));
  const e = await event(owner);
  await owner
    .rpc("add_guest", {
      e,
      guest_name: "Marwo 100% _ Noor",
      seats: 1,
      contact_detail: "private@example.test",
    })
    .then(ok);
  await owner.rpc("add_guest", { e, guest_name: "Marwo 100A B Noor", seats: 1 }).then(ok);
  const results = ok(
    await owner.rpc("guest_list", { e, search_term: "100% _", recent_first: true }),
  );
  assert.equal(results.length, 1);
  assert.equal(results[0].contact, "private@example.test");
  assert.deepEqual(
    ok(await other.rpc("guest_list", { e, search_term: "100% _", recent_first: true })),
    [],
  );
  assert.deepEqual(
    ok(await admin.rpc("guest_list", { e, search_term: "100% _", recent_first: true })),
    [],
  );
  assert.deepEqual(ok(await other.from("events").select("id").eq("id", e)), []);
  assert.deepEqual(ok(await other.from("event_updates").select("event_id").eq("event_id", e)), []);
  assert.equal(ok(await admin.from("events").select("id").eq("id", e)).length, 1);
  assert.ok(!ok(await admin.rpc("my_events")).some((r) => r.id === e));
  denied(await anon.rpc("my_events"));
  denied(await other.from("guests").insert({ event_id: e, name: "Unauthorized", permitted: 1 }));
});

test("photos stay event private and download and upload quotas survive concurrency", async () => {
  const [owner, other, door] = await Promise.all(["owner", "other", "door"].map(login));
  const e = await event(other),
    foreign = await event(owner);
  const asset = e + "/" + randomUUID() + ".webp";
  const ownerStorage = other.storage.from("invitation-assets");
  await service.storage
    .from("invitation-assets")
    .upload(asset, new Uint8Array([1, 2, 3]), { contentType: "image/webp" })
    .then(ok);
  assert.equal((await ownerStorage.download(asset).then(ok)).size, 3);
  for (const db of [anon, owner, door]) {
    denied(await db.storage.from("invitation-assets").download(asset));
    denied(await db.storage.from("invitation-assets").createSignedUrl(asset, 30));
  }
  denied(await ownerStorage.update(asset, new Uint8Array([1]), { contentType: "image/webp" }));
  assert.equal(ok(await owner.rpc("reserve_photo_upload", { e })), false);
  denied(await anon.rpc("reserve_photo_upload", { e }));
  const user = ok(await other.auth.getUser()).user;
  // An independent account keeps this quota test repeatable and isolated.
  const credentials = { email: randomUUID() + "@example.test", password: randomUUID() };
  await service.auth.admin.createUser({ ...credentials, email_confirm: true }).then(ok);
  const fresh = client();
  await fresh.auth.signInWithPassword(credentials).then(ok);
  const photoEvent = await event(fresh);
  const ticks = await Promise.all(
    Array.from({ length: 18 }, () => fresh.rpc("reserve_photo_upload", { e: photoEvent })),
  );
  assert.equal(ticks.filter((r) => ok(r)).length, 12);
  assert.ok(user.id);
  const design = { template: "garden-letter", version: 1, settings: { asset }, publish: true };
  denied(await owner.rpc("save_edition", { ...design, e: foreign }));
  await other.rpc("save_edition", { ...design, e }).then(ok);
  const { g, token } = await addAndIssue(other, e, "Photo guest");
  for (let batch = 0; batch < 4; batch++) {
    const replies = await Promise.all(
      Array.from({ length: 15 }, () => service.rpc("invitation_photo", { token })),
    );
    assert.equal(replies.filter((r) => ok(r) === asset).length, 15);
  }
  assert.equal(ok(await service.rpc("invitation_photo", { token })), null);
  await other.rpc("revoke_invitation_link", { e, g }).then(ok);
  assert.equal(ok(await anon.rpc("read_invitation", { token })), null);
});
