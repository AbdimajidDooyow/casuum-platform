import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { migrationFiles, migrationDigest, requireCheck } from "./checks.mjs";

const origin = process.argv[2];
requireCheck(
  /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin),
  "Expected the assigned Vercel HTTPS origin",
);
const root = resolve(".casuum-local", "hosted", "supabase");
const migrations = join(root, "migrations");
const files = migrationFiles();
requireCheck(
  !existsSync(join(root, "seed.sql")),
  "Unexpected seed file in the hosted work directory",
);
mkdirSync(migrations, { recursive: true });
requireCheck(
  readdirSync(migrations).every((name) => files.some((file) => file.name === name)),
  "Unexpected migration in hosted work directory",
);
for (const file of files) writeFileSync(join(migrations, file.name), file.sql);

const callbacks = ["en", "so"].flatMap((lang) => {
  const confirm = origin + "/auth/confirm?lang=" + lang;
  return [confirm, confirm + "&flow=reset"];
});
writeFileSync(
  join(root, "config.toml"),
  `project_id = "casuum-hosted"
[api]
enabled = true
schemas = ["public"]
extra_search_path = ["public", "extensions"]
max_rows = 200
[db]
major_version = 17
[db.seed]
enabled = false
sql_paths = []
[storage]
enabled = true
file_size_limit = "5MiB"
[auth]
enabled = true
site_url = "${origin}"
additional_redirect_urls = ${JSON.stringify(callbacks)}
enable_signup = true
enable_anonymous_sign_ins = false
enable_manual_linking = false
minimum_password_length = 10
[auth.email]
enable_signup = true
double_confirm_changes = true
enable_confirmations = true
max_frequency = "1m"
otp_length = 8
otp_expiry = 3600
[auth.sms]
enable_signup = false
enable_confirmations = false
`,
);
console.log(
  "Prepared",
  files.length,
  "migrations without development assets. Digest",
  migrationDigest(files),
);
