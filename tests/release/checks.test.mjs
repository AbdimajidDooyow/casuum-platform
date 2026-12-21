import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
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
  assert.equal(deploymentAction([{ ...ready, aliasAssigned: 123 }]).action, "verify");
});

test("no native Git deployment or local-only assets in the remote build", async () => {
  assert.equal(JSON.parse(readFileSync("vercel.json", "utf8")).git.deploymentEnabled, false);
  const ignored = readFileSync(".vercelignore", "utf8").split(/\r?\n/);
  for (const file of [".env*", ".casuum-local", "supabase", "tests", "scripts", ".next", ".git"])
    assert.ok(ignored.includes(file));
  await assert.rejects(smoke("http://casuum.vercel.app"));
  await assert.rejects(smoke("https://casuum.vercel.app.evil.example"));
});
