# Casuum recovery

## Deployment failure

1. Freeze future publishes with `gh variable set CASUUM_RELEASE_ENABLED --body false`. This affects new jobs. Inspect any in-flight job before deciding whether to stop it. Capture the commit and deployment IDs and failure stage. Keep provider logs private.
2. If verification or a staged build failed, confirm the currently served revision. Check runtime variables, token expiration, the exact migration digest, prior deploy status and provider limits. Rerun the failed job after a transient failure. A code or build-time configuration fix needs a new verified commit.
3. If a promoted release breaks, check schema compatibility first. On Hobby, [rollback](https://vercel.com/docs/cli/rollback) can restore only the immediately preceding production deployment. From the confirmed Casuum project run `vercel rollback <previous-deployment-id>` and `vercel rollback status`. There is no earlier revision on the first release. For a first-release incident freeze publication, restrict access if necessary and ship a verified forward fix.
4. Verify HTTPS and the expected revision with the same read-only probes as CI. Rollback changes routing only. Preserve database history. Correct schema errors with a reviewed forward migration. Re-enable automatic delivery after resolving the incident, then run the workflow on the corrected main revision.

## Database and storage

The initial hosted database contained no user records or objects. The committed migrations and hosted configuration reconstruct that starting state. CI tests migration replay in fresh local Supabase and hosted verification checks metadata without writing test data.

For populated use, arrange a private encrypted location outside the source tree before collecting irreplaceable data. [Supabase backup guidance](https://supabase.com/docs/guides/platform/backups) recommends regular off-site exports for Free projects. No automatic off-site backup or recovery-time guarantee is included. Export before schema changes and after significant data changes. Never place dumps in CI artifacts, chat, Git or a public bucket.

- Confirm the hosted project reference and use the separate linked work directory in [Deployment](deployment.md). Use `supabase db dump --linked --workdir .casuum-local/hosted` with `--role-only`, default schema mode and `--data-only --use-copy` as separate exports, each with `--file` pointing to a different encrypted destination. Verify the exported tables, especially private permissions, migration history and Auth identities. Review the CLI's managed-schema exclusions. Preserve any additional required managed records using the provider's supported [restore procedure](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore).
- Back up private Storage files separately using authenticated Storage access. Keep an encrypted manifest of object names, sizes and checksums. A database dump contains no file contents. Keep environment configuration and key recovery in a separate access-controlled vault. Restrict readers, define retention, and document the last successful export and restore drill.
- Test restoration on a separate disposable, isolated destination with outbound mail disabled. Verify schema, role grants, RLS, Auth relationships, event and guest counts, object checksums and invitation access. Never run restoration tests against the live project or overwrite the existing local stack. Obtain explicit approval before replacing any existing data or cutting over a restored system.

No populated restore has been tested. Keep this limitation visible until a full isolated recovery drill has passed.
