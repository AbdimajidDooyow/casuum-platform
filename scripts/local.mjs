import { spawnSync } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, mkdirSync, renameSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { parseEnv } from "node:util";
import { seedLocal } from "./seed-local.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const project = "casuum-workspace-dev";
const url = "http://127.0.0.1:57421";
const secretsFile = ".casuum-local/compose.env";
const cli = join(
  dirname(createRequire(import.meta.url).resolve("supabase/package.json")),
  "dist/supabase.js",
);
const windowsDocker = join(
  process.env.LOCALAPPDATA || "",
  "Programs/DockerDesktop/resources/bin/docker.exe",
);
const docker = process.platform === "win32" && existsSync(windowsDocker) ? windowsDocker : "docker";
const random = (n) => randomBytes(n).toString("hex");
function run(bin, args, input) {
  const result = spawnSync(bin, args, {
    encoding: "utf8",
    input,
    maxBuffer: 32 * 1024 * 1024,
    windowsHide: true,
  });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw Error(
      ((result.stderr || "") + " " + (result.stdout || "Command failed"))
        .replace(/eyJ[\w.-]+|postgres(?:ql)?:\/\/[^\s]+|\b[0-9a-f]{32,}\b/g, "[redacted]")
        .slice(-2000),
    );
  return result.stdout.trim();
}
function jwt(role, secret) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const body =
    encode({ alg: "HS256", typ: "JWT" }) +
    "." +
    encode({
      role,
      iss: "supabase",
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 10 * 365 * 86400,
    });
  return body + "." + createHmac("sha256", secret).update(body).digest("base64url");
}
function environment() {
  if (!existsSync(secretsFile)) {
    if (
      run(docker, ["volume", "ls", "--filter", "label=com.docker.compose.project=" + project, "-q"])
    )
      throw Error("Existing Casuum volumes need their original local credentials.");
    const secret = random(40);
    const values = {
      POSTGRES_PASSWORD: random(24),
      JWT_SECRET: secret,
      ANON_KEY: jwt("anon", secret),
      SERVICE_ROLE_KEY: jwt("service_role", secret),
      DASHBOARD_USERNAME: "casuum",
      DASHBOARD_PASSWORD: random(24),
      REALTIME_DB_ENC_KEY: random(8),
      SECRET_KEY_BASE: random(48),
      RELEASE_COOKIE: random(24),
      SUPABASE_PUBLIC_URL: url,
      API_EXTERNAL_URL: url,
      SITE_URL: "http://localhost:3000",
      ADDITIONAL_REDIRECT_URLS:
        "http://localhost:3000/auth/confirm,http://127.0.0.1:3000/auth/confirm",
      POSTGRES_HOST: "db",
      POSTGRES_PORT: "5432",
      POSTGRES_DB: "postgres",
      JWT_EXPIRY: "3600",
      DISABLE_SIGNUP: "false",
      ENABLE_EMAIL_SIGNUP: "true",
      ENABLE_EMAIL_AUTOCONFIRM: "false",
      ENABLE_PHONE_SIGNUP: "false",
      ENABLE_PHONE_AUTOCONFIRM: "false",
      ENABLE_ANONYMOUS_USERS: "false",
      SMTP_ADMIN_EMAIL: "invites@example.test",
      SMTP_HOST: "mail",
      SMTP_PORT: "1025",
      SMTP_USER: "",
      SMTP_PASS: "",
      SMTP_SENDER_NAME: "Casuum",
      PGRST_DB_SCHEMAS: "public,storage",
      PGRST_DB_MAX_ROWS: "200",
      PGRST_DB_EXTRA_SEARCH_PATH: "public,extensions",
      GLOBAL_S3_BUCKET: "casuum",
      STORAGE_TENANT_ID: "casuum",
      REGION: "local",
      S3_PROTOCOL_ACCESS_KEY_ID: random(12),
      S3_PROTOCOL_ACCESS_KEY_SECRET: random(32),
      IMGPROXY_AUTO_WEBP: "true",
    };
    for (const type of ["CONFIRMATION", "INVITE", "RECOVERY", "EMAIL_CHANGE"])
      values["MAILER_URLPATHS_" + type] = "/auth/v1/verify";
    mkdirSync(".casuum-local", { recursive: true, mode: 0o700 });
    writeFileSync(
      secretsFile,
      Object.entries(values)
        .map(([k, v]) => k + "=" + v)
        .join("\n") + "\n",
      { flag: "wx", mode: 0o600 },
    );
  }
  return parseEnv(readFileSync(secretsFile, "utf8"));
}
function write(path, contents) {
  writeFileSync(path + ".tmp", contents, { mode: 0o600 });
  renameSync(path + ".tmp", path);
}
function appEnv(env) {
  const previous = existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "";
  const old = parseEnv(previous);
  if (old.NEXT_PUBLIC_SUPABASE_URL && old.NEXT_PUBLIC_SUPABASE_URL !== url)
    throw Error("A different Supabase URL is configured in .env.local.");
  const keys = {
    NEXT_PUBLIC_SUPABASE_URL: url,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: env.ANON_KEY,
    SUPABASE_SECRET_KEY: env.SERVICE_ROLE_KEY,
  };
  const lines = previous
    .split(/\r?\n/)
    .filter((line) => !Object.keys(keys).some((k) => line.startsWith(k + "=")));
  write(
    ".env.local",
    lines.join("\n").trimEnd() +
      "\n" +
      Object.entries(keys)
        .map(([k, v]) => k + "=" + v)
        .join("\n") +
      "\n",
  );
}
try {
  const command = process.argv[2];
  if (!["up", "down", "types", "migrate", "seed", "status", "check-grants"].includes(command))
    throw Error("Use up, down, types, migrate, seed, check-grants or status.");
  const endpoint =
    process.env.DOCKER_HOST ||
    run(docker, ["context", "inspect", "--format", "{{.Endpoints.docker.Host}}"]);
  if (!/^(npipe:\/\/\/\/\.\/pipe\/|unix:\/\/\/)/.test(endpoint))
    throw Error("Select a local Docker engine.");
  const env = environment();
  const compose = (...args) =>
    run(docker, [
      "compose",
      "--project-name",
      project,
      "--env-file",
      secretsFile,
      "-f",
      "supabase/local/compose.yml",
      ...args,
    ]);
  const dbUrl = "postgresql://postgres:" + env.POSTGRES_PASSWORD + "@127.0.0.1:57422/postgres";
  const sb = (...args) => run(process.execPath, [cli, ...args, "--workdir", root]);
  if (command === "down") {
    compose("stop");
    console.log("Casuum stopped. Volumes retained.");
  }
  if (command === "status") console.log(compose("ps"));
  if (command === "up") {
    console.log("Starting Casuum services on loopback. The first run downloads their images.");
    compose("up", "-d", "--wait", "--wait-timeout", "240");
  }
  if (["up", "migrate", "types", "seed", "check-grants"].includes(command)) {
    const services = JSON.parse(
      "[" + compose("ps", "--format", "json").trim().split(/\r?\n/).filter(Boolean).join(",") + "]",
    ).flat();
    const db = services.find((s) => s.Service === "db");
    if (!db || !db.Publishers?.some((p) => p.PublishedPort === 57422 && p.URL === "127.0.0.1"))
      throw Error("Expected the local Casuum database.");
    if (services.some((s) => s.Publishers?.some((p) => p.PublishedPort && p.URL !== "127.0.0.1")))
      throw Error("Unexpected public port mapping.");
  }
  if (command === "check-grants") {
    const sql = readFileSync("tests/integration/hosted-grants.sql", "utf8").replace(
      "-- hosted migration",
      () => readFileSync("supabase/migrations/20261221002300_disable_hosted_checkout.sql", "utf8"),
    );
    run(
      docker,
      [
        "compose",
        "--project-name",
        project,
        "--env-file",
        secretsFile,
        "-f",
        "supabase/local/compose.yml",
        "exec",
        "-T",
        "db",
        "psql",
        "-X",
        "-v",
        "ON_ERROR_STOP=1",
        "-U",
        "postgres",
        "-d",
        "postgres",
      ],
      sql,
    );
    console.log("Hosted checkout grants verified in a rolled back local transaction.");
  }
  if (command === "up" || command === "migrate") {
    sb("migration", "up", "--db-url", dbUrl);
    const seed =
      readFileSync("supabase/seed.sql", "utf8") +
      "\n" +
      readFileSync("scripts/local-billing.sql", "utf8");
    run(
      docker,
      [
        "compose",
        "--project-name",
        project,
        "--env-file",
        secretsFile,
        "-f",
        "supabase/local/compose.yml",
        "exec",
        "-T",
        "db",
        "psql",
        "-U",
        "postgres",
        "-d",
        "postgres",
        "-v",
        "ON_ERROR_STOP=1",
      ],
      seed + "\nnotify pgrst, 'reload schema';\n",
    );
  }
  if (["up", "migrate", "types"].includes(command)) {
    const data = sb("gen", "types", "typescript", "--db-url", dbUrl, "--schema", "public");
    if (!data.includes("export type Database")) throw Error("Missing generated database types.");
    mkdirSync("src/lib/supabase", { recursive: true });
    write("src/lib/supabase/database.types.ts", data + "\n");
  }
  if (command === "up" || command === "seed") {
    appEnv(env);
    await seedLocal({
      API_URL: url,
      ANON_KEY: env.ANON_KEY,
      SERVICE_ROLE_KEY: env.SERVICE_ROLE_KEY,
    });
    const reviewer = JSON.parse(readFileSync(".casuum-local/accounts.json", "utf8")).find(
      (a) => a.role === "admin",
    );
    if (
      !reviewer ||
      !/^admin-[a-f0-9]{16}@example\.test$/.test(reviewer.email) ||
      !/^\w{8}-[a-f0-9-]{27}$/.test(reviewer.id)
    )
      throw Error("Local reviewer identity is invalid.");
    const grantLocal =
      "insert into private.administrators(id) select id from auth.users where id='" +
      reviewer.id +
      "' and email='" +
      reviewer.email +
      "' on conflict do nothing;";
    run(
      docker,
      [
        "compose",
        "--project-name",
        project,
        "--env-file",
        secretsFile,
        "-f",
        "supabase/local/compose.yml",
        "exec",
        "-T",
        "db",
        "psql",
        "-X",
        "-v",
        "ON_ERROR_STOP=1",
        "-U",
        "postgres",
        "-d",
        "postgres",
      ],
      grantLocal,
    );
    console.log("Casuum is ready at " + url + ".");
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
