import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function requireCheck(ok, message) {
  if (!ok) throw new Error(message);
}

export function migrationFiles() {
  const dir = "supabase/migrations";
  const names = readdirSync(dir).sort();
  requireCheck(
    names.length && names.every((file) => /^\d{14}_[a-z0-9_]+\.sql$/.test(file)),
    "Check migration filenames",
  );
  return names.map((name) => ({
    name,
    sql: readFileSync(join(dir, name), "utf8").replaceAll("\r\n", "\n"),
  }));
}

export function migrationDigest(files = migrationFiles()) {
  return createHash("sha256").update(JSON.stringify(files)).digest("hex");
}

export function releaseTarget(env, head) {
  requireCheck(
    env.GITHUB_ACTIONS === "true" &&
      ["push", "workflow_dispatch"].includes(env.GITHUB_EVENT_NAME) &&
      env.GITHUB_REPOSITORY === "AbdimajidDooyow/casuum-platform" &&
      env.GITHUB_REF === "refs/heads/main" &&
      /^[a-f0-9]{40}$/.test(env.GITHUB_SHA) &&
      env.GITHUB_SHA === head,
    "Expected the verified current main commit",
  );
  requireCheck(
    env.MIGRATIONS_DIGEST === migrationDigest(),
    "Apply and verify the reviewed migrations before deploying",
  );
  requireCheck(
    /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(env.APP_ORIGIN),
    "Unverified production domain",
  );
  requireCheck(
    /^prj_[a-zA-Z0-9]+$/.test(env.VERCEL_PROJECT_ID) &&
      /^team_[a-zA-Z0-9]+$/.test(env.VERCEL_ORG_ID),
    "Missing Vercel project binding",
  );
}

export function deploymentAction(deployments, productionId, domains = [], origin) {
  const ready = deployments.find((item) => item.readyState === "READY");
  if (ready) {
    // A staged build can have aliasAssigned set even with zero project domains.
    const live =
      ready.uid === productionId && domains.some(({ alias }) => "https://" + alias === origin);
    return { action: live ? "verify" : "promote", id: ready.uid };
  }
  requireCheck(
    deployments.every((item) => ["ERROR", "CANCELED"].includes(item.readyState)),
    "Another deployment is in progress",
  );
  return { action: "build" };
}

export function checkUpload(files, tracked) {
  const uploaded = new Set(files.map((file) => file.path));
  for (const name of tracked) {
    if (/^(src\/|public\/|next\.config\.ts$|pnpm-lock\.yaml$|package\.json$)/.test(name))
      requireCheck(uploaded.has(name), "Missing application file in Vercel upload: " + name);
  }
  for (const name of uploaded)
    requireCheck(
      !/^(\.env|\.casuum-local\/|\.git\/|\.next\/|supabase\/|tests\/|scripts\/)/.test(name),
      "Local-only file detected in Vercel upload",
    );
}
