import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { checkUpload, deploymentAction, releaseTarget, requireCheck } from "./checks.mjs";
import { verifyRelease } from "./smoke.mjs";

const env = process.env;
const { GITHUB_SHA: sha, VERCEL_ORG_ID: team, VERCEL_PROJECT_ID: project } = env;
async function get(url, token) {
  requireCheck(token, "Missing release credentials");
  const res = await fetch(url, {
    headers: { Authorization: "Bearer " + token },
    redirect: "error",
    signal: AbortSignal.timeout(20000),
  });
  requireCheck(res.ok, new URL(url).hostname + " verification failed (HTTP " + res.status + ")");
  return res.json();
}
async function checkHead() {
  const ref = await get(
    "https://api.github.com/repos/AbdimajidDooyow/casuum-platform/git/ref/heads/main",
    env.GH_TOKEN,
  );
  releaseTarget(env, ref.object.sha);
}
const api = (path) => get("https://api.vercel.com/" + path, env.VERCEL_TOKEN);
async function deployment() {
  const { deployments } = await api(
    "v7/deployments?projectId=" +
      project +
      "&teamId=" +
      team +
      "&target=production&meta-casuumRevision=" +
      sha,
  );
  requireCheck(
    deployments.every((item) => item.projectId === project && item.meta?.casuumRevision === sha),
    "Unexpected deployment metadata",
  );
  const productionId = site.targets?.production?.id;
  const current = deployments.find((item) => item.readyState === "READY");
  const domains =
    current && current.uid === productionId
      ? (await api("v2/deployments/" + current.uid + "/aliases?teamId=" + team)).aliases
      : [];
  return deploymentAction(deployments, productionId, domains, env.APP_ORIGIN);
}
function vercel(...args) {
  // Do not forward GitHub credentials, print the CLI's build output, or put tokens in argv.
  const options = {
    env: {
      PATH: env.PATH,
      HOME: env.HOME,
      CI: "1",
      VERCEL_TELEMETRY_DISABLED: "1",
      VERCEL_TOKEN: env.VERCEL_TOKEN,
      VERCEL_PROJECT_ID: project,
      VERCEL_ORG_ID: team,
    },
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
    maxBuffer: 8 * 1024 * 1024,
  };
  try {
    return execFileSync("vercel", args, options);
  } catch {
    throw new Error("Vercel " + args[0] + " failed. Inspect the private deployment logs.");
  }
}

releaseTarget(env, execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim());
requireCheck(
  JSON.parse(readFileSync("vercel.json", "utf8")).git?.deploymentEnabled === false,
  "Unexpected Vercel Git deployments",
);
requireCheck(
  !execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim() &&
    ![".env.local", ".casuum-local", ".vercel", ".next"].some((file) => existsSync(file)),
  "Expected a clean release checkout",
);
await checkHead();
// A project-scoped Vercel token cannot read team billing. The verified Hobby
// project and owner are bound by the main-only GitHub environment.
const site = await api("v9/projects/" + project + "?teamId=" + team);
requireCheck(
  site.id === project && site.accountId === team && !site.link,
  "Expected the Actions-only project",
);
const domains = await api("v9/projects/" + project + "/domains?teamId=" + team);
requireCheck(
  domains.domains.some((domain) => domain.verified && "https://" + domain.name === env.APP_ORIGIN),
  "Production domain mismatch",
);
let target = await deployment();
if (target.action === "build") {
  const preview = JSON.parse(vercel("deploy", "--dry", "--json", "--prod"));
  checkUpload(
    preview.files,
    execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0"),
  );
  vercel(
    "deploy",
    "--prod",
    "--skip-domain",
    "--yes",
    "--meta",
    "casuumRevision=" + sha,
    "--build-env",
    "CASUUM_REVISION=" + sha,
  );
  target = await deployment();
}
requireCheck(
  target.id && /^dpl_[a-zA-Z0-9]+$/.test(target.id),
  "No ready deployment for this revision",
);
await checkHead();
if (target.action === "promote") vercel("promote", target.id, "--yes");
await verifyRelease(env.APP_ORIGIN, sha);
