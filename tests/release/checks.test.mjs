import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  checkUpload,
  deploymentAction,
  migrationDigest,
  migrationFiles,
  releaseTarget,
} from "../../scripts/release/checks.mjs";
import { smoke } from "../../scripts/release/smoke.mjs";

test("only the approved repository and current main can deploy with matching migrations", () => {
  const env = {
    GITHUB_ACTIONS: "true",
    GITHUB_EVENT_NAME: "push",
    GITHUB_REPOSITORY: "AbdimajidDooyow/casuum-platform",
    GITHUB_REF: "refs/heads/main",
    GITHUB_SHA: "a".repeat(40),
    APP_ORIGIN: "https://casuum.vercel.app",
    VERCEL_ORG_ID: "team_example",
    VERCEL_PROJECT_ID: "prj_example",
    MIGRATIONS_DIGEST: migrationDigest(),
  };
  releaseTarget(env, env.GITHUB_SHA);
  assert.throws(() => releaseTarget(env, "b".repeat(40)));
  for (const overrides of [
    { GITHUB_REF: "refs/heads/ops/first-deployment" },
    { GITHUB_EVENT_NAME: "pull_request" },
    { GITHUB_REPOSITORY: "someone/fork" },
    { GITHUB_ACTIONS: "false" },
    { APP_ORIGIN: "http://localhost:3000" },
    { MIGRATIONS_DIGEST: migrationDigest(migrationFiles().slice(0, -1)) },
  ]) {
    assert.throws(() => releaseTarget({ ...env, ...overrides }, env.GITHUB_SHA));
  }
});

test("reruns reuse ready revisions and reject concurrent builds", () => {
  const ready = { readyState: "READY", uid: "dpl_example" };
  assert.equal(deploymentAction([]).action, "build");
  assert.equal(deploymentAction([{ readyState: "ERROR" }]).action, "build");
  assert.throws(() => deploymentAction([{ readyState: "BUILDING" }]));
  assert.equal(deploymentAction([ready]).action, "promote");
  const staged = { ...ready, aliasAssigned: 123 };
  const origin = "https://casuum.vercel.app";
  const domains = [{ alias: "casuum.vercel.app" }];
  assert.equal(deploymentAction([staged], ready.uid, [], origin).action, "promote");
  assert.equal(deploymentAction([staged], "dpl_old", domains, origin).action, "promote");
  assert.equal(deploymentAction([staged], ready.uid, domains, origin).action, "verify");
});

test("verify the actual upload keeps runtime code and excludes infrastructure", () => {
  const names = ["src/lib/supabase/server.ts", "public/logo.svg", "supabase/config.toml"];
  const app = names.slice(0, 2).map((path) => ({ path }));
  checkUpload(app, names);
  assert.throws(() => checkUpload(app.slice(1), names), /Missing application/);
  for (const path of ["supabase/config.toml", ".env.local", ".casuum-local/accounts.json"])
    assert.throws(() => checkUpload([...app, { path }], names), /Local-only/);
});

test("no native Git deployment or local-only assets in the remote build", async () => {
  assert.equal(JSON.parse(readFileSync("vercel.json", "utf8")).git.deploymentEnabled, false);
  const ignored = readFileSync(".vercelignore", "utf8").split(/\r?\n/);
  for (const file of [".env*", ".casuum-local", "/supabase/", "tests", "scripts", ".next", ".git"])
    assert.ok(ignored.includes(file));
  assert.ok(!ignored.includes("supabase"), "The app needs src/lib/supabase in the upload");
  await assert.rejects(smoke("http://casuum.vercel.app"));
  await assert.rejects(smoke("https://casuum.vercel.app.evil.example"));
});
