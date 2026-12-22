# Casuum personal preview

The approved HTTPS origin is [casuum-personal.vercel.app](https://casuum-personal.vercel.app). The [delivery workflow](../.github/workflows/delivery.yml) connects [GitHub](https://github.com/AbdimajidDooyow/casuum-platform/actions/workflows/delivery.yml) to the Vercel Hobby project `casuum-personal`. Supabase Free runs in Mumbai in the dedicated Casuum Personal organization. Vercel functions use Mumbai and Node 24. Use only for personal non-commercial simulation under [Vercel's Hobby terms](https://vercel.com/legal/terms). Check both providers' plan and usage dashboards before changing capacity or moving to commercial use. No paid add-ons, real checkout, preview deployments or local data are needed.

## Routine updates

1. Work on a branch. Use Node 24, the pinned pnpm, Docker and `pnpm install --frozen-lockfile`. Start only this checkout's services with `pnpm db:up`, then `pnpm dev`. Stop Next with Ctrl+C and use `pnpm db:down` to stop Casuum while keeping its volumes. Local data and environment files stay on the workstation.
2. Open a PR against `main`. Review code, workflow edits, permissions and migrations. GitHub's **Verify Casuum** runs in an isolated standard Ubuntu runner without cloud credentials. It checks formatting, ESLint, TypeScript, unit and release tests, migration replay, generated types, grants, real PostgreSQL integration, production build, production checkout and Playwright. Generated test accounts exist only in the runner's local services.
3. After review, merge to `main`. The push runs verification again. The **Publish verified main** job needs a green verification job, the original repository, main, a production branch policy, and the repository variable `CASUUM_RELEASE_ENABLED=true`. The environment allows only the main branch. Keep Vercel's native Git integration disconnected. The project also has `git.deploymentEnabled=false`. Do not add deploy hooks.
4. A clean runner checks the exact main SHA, project, domain and reviewed migration digest. It checks the Vercel dry-run file list against all tracked source and public assets, including `src/lib/supabase`, and rejects local-only inputs. It submits a remote production build with automatic aliasing disabled, checks main again, promotes and verifies the assigned HTTPS domain. Only one release can run at a time. Retries reuse a ready deployment for that revision. Promotion is skipped only when both the production target and the actual alias mapping match. A staged deployment can report an alias timestamp before it has any domains. If a build is still active, inspect it before retrying. If the SHA is stale, follow the latest main run.
5. The smoke test reads the homepage and revision header, both language sign-in and registration forms, signed-out redirects, missing-code recovery redirects and guest privacy headers. A separate runner opens the public home, protected event route and sign-up pages in Chrome at 1366 px and 390 px without any service credentials. Neither probe registers an account or changes data. A failed post-promotion check needs immediate review using [Recovery](backup-and-recovery.md). For a manual retry run the workflow on main. It repeats verification.

## Configuration and secrets

- GitHub's **production** environment holds one secret, a [project-scoped Vercel token](https://vercel.com/docs/accounts/access-tokens). Rotate before expiration via the hidden prompt in `gh secret set VERCEL_TOKEN --env production`. Verify a release, then revoke the old token. Protect workflow edits like production access. Keep Supabase management, database and service credentials out of GitHub.
- Production environment variables in GitHub are `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `APP_ORIGIN` and `MIGRATIONS_DIGEST`. Check Hobby eligibility in the owner session. A project-only token cannot read team billing.
- Vercel production holds `APP_ORIGIN`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `ENABLE_EXPERIMENTAL_COREPACK=1` and sensitive `SUPABASE_SECRET_KEY`. The two public variables are embedded when building. Use Supabase's publishable and secret key types. Never put a privileged value under a public prefix. Transfer over protected input, never through job output, command arguments, or committed files. Build validation rejects local URLs, invalid key types and public copies of the secret. After rotation deploy a new revision, verify it, then revoke the old key.
- The server uses privileged access for account closure and validated invitation image operations. Application actions and database grants disable checkout. Do not copy local grants, local fixtures, local Auth accounts, Compose secrets, or a development backup to the hosted database.
- Supabase email confirmation is enabled. Anonymous and phone sign-ins are off. Passwords require ten characters. Site URL is the origin above. Allow only `/auth/confirm?lang=en`, `/auth/confirm?lang=so` and the same paths with `&flow=reset`. Confirm links in the browser that started the flow. The [built-in email service](https://supabase.com/docs/guides/auth/auth-smtp) is limited to project team addresses and low send rates. Guests use their individual link without an account. Keep the team email notice until a verified sender is configured and tested. Then set `CASUUM_CUSTOM_SMTP=1` in Vercel and deploy a new revision.
- The private `invitation-assets` bucket accepts JPEG, PNG and WebP up to 5 MiB. Server uploads validate and re-encode a smaller source to WebP. Access depends on event permissions or a valid guest invitation. Realtime publishes event updates. Check [Free plan limits](https://supabase.com/pricing) and pausing before a demonstration.

## Diagnosing a timeout

Check the latest GitHub Actions run and the production revision separately. A post-release browser failure can occur after a successful promotion. The public browser job records the runner's A records, selected edge address, certificate expiry and negotiated TLS version. It validates the certificate and requires a matching revision. In Vercel verify the domain is assigned to the same deployment as the current production target.

Compare DNS answers and the result of `curl -Iv --connect-timeout 15 https://casuum-personal.vercel.app/` on the affected connection and an independent network. A TCP timeout before certificate negotiation has no HTTP status or application response. A successful probe elsewhere cannot establish reachability from every network. Record the time, failing addresses and connection stage for the network operator and Vercel. Keep credentials, cookies and invitation URLs out of reports. See [Vercel domain troubleshooting](https://vercel.com/docs/domains/troubleshooting). Keep changes on the verified release path.

## Hosted migrations

Keep the original local Supabase work directory unlinked from Cloud. Use the pinned CLI and a signed-in account. Verify the project reference in the dashboard first. The preparation command writes a separate ignored work directory with only production config and reviewed migrations. It disables seeds. Recreate it on a fresh checkout as needed.

```sh
node scripts/release/prepare-db.mjs https://casuum-personal.vercel.app
pnpm exec supabase link --project-ref <verified-ref> --workdir .casuum-local/hosted
pnpm exec supabase migration list --linked --workdir .casuum-local/hosted
pnpm exec supabase db push --linked --dry-run --workdir .casuum-local/hosted
pnpm exec supabase config diff --project-ref <verified-ref> --workdir .casuum-local/hosted
```

Compare the exact files with review, ensure a backup exists for populated systems, and obtain approval for any destructive or irreversible operation. Use backward-compatible additive changes before the application update. Leave historical files immutable. Changes to configuration are independent of SQL. Push config only after reviewing each difference. Never run local development scripts, integration tests, load tests, resets or seeding against this project.

```sh
pnpm exec supabase db push --linked --workdir .casuum-local/hosted
pnpm exec supabase config push --project-ref <verified-ref> --workdir .casuum-local/hosted
pnpm exec supabase db query --linked --workdir .casuum-local/hosted --file <absolute-path-to-scripts/release/verify-hosted.sql>
pnpm exec supabase migration list --linked --workdir .casuum-local/hosted
```

Verify all boolean checks, migration versions and count. Repeat the config diff and confirm there are no pending updates. Only then use `gh variable set MIGRATIONS_DIGEST --env production --body <reviewed-digest>` with the digest printed by the preparation command. Rerun main if it was waiting for the schema. The workflow has no database administration credential and cannot approve its own schema changes.
