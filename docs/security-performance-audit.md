# Casuum security and performance audit

## Environment and scope

The audit used the existing Casuum Docker stack on loopback, PostgreSQL 17, the installed Chrome browser, and local Supabase Auth, Storage and Realtime. The Windows host reported an Intel Core i7-10610U, eight logical processors and 32 GiB RAM. The load script creates a dedicated event, configures a temporary local package, disables the offer after activation, and archives the test event after the run. Existing records and migrations were preserved. Test records remain in the local database. No public service was provisioned.

## Security and integrity

- Checked 22 live policies across the application and Storage with [the catalog assertions](../tests/integration/policy-audit.sql). The assertions also check RLS, private table grants, the anonymous RPC allowlist and explicit search paths. Real Supabase sessions test ordinary accounts, administrators, owners, co-organizers, family inviters, gate staff and guests without an account.
- A normal event book now lists only owned or joined events. Administrative lookup stays in the administration area. Private data and exports are served with `Cache-Control: private, no-store`. Guest credentials are carried in the link fragment and sent to the server in a request body. The guest routes set cache, referrer and indexing controls. Revoked links and previously issued entry passes cannot start new admissions.
- Admission retries must match the original operation, operator, event, quantity and entry credential or manual guest. A digest is saved in a private table for new scanned admissions, which also allows the exact original scan to finish a retry after link revocation. Older receipts continue to resolve retries while their original guest and credential are still identifiable. One realtime signal now follows each admission instead of two. The report and gate screens keep live updates. The event overview loads a fresh snapshot when opened, which avoids background refreshes competing with navigation.
- Verified owner and co-organizer photo access, cross-event path rejection, denied direct writes and denied signing by guests or unrelated accounts. Uploads validate file size, actual image format, pixel count and single-frame input before storing re-encoded WebP. The server reserves upload quota before decoding. Photo responses bypass shared caches.
- Verified package limits, independent payment review, concurrent confirmations, terminal payment records, and production isolation of simulation. Checkout throttling now serializes by buyer across events. The [billing handoff](./billing.md) documents required WAAFI merchant onboarding, authentic notifications, settlement, reconciliation and tests.

### Abuse limits

| Operation             | Limit             | Scope        |
| --------------------- | ----------------- | ------------ |
| Event creation        | 60 per minute     | Account      |
| Team invitations      | 120 per minute    | Event        |
| Photo uploads         | 12 per 10 minutes | Account      |
| Guest photo downloads | 60 per minute     | Guest record |
| Guest replies         | 15 per minute     | Guest record |
| Payment attempts      | 30 per minute     | Buyer        |
| Support requests      | 1 per minute      | Account      |

Invalid guest links are rejected through input checks and indexed digest lookups. Production still needs edge limits for general anonymous traffic, TLS, and hosted Auth rate configuration. Abuse controls do not use browser-supplied client IPs. The rate table retains one row per identity and operation. Long-lived installations should define a retention process with production monitoring.

### References

- [Supabase guidance on database functions and grants](https://supabase.com/docs/guides/database/functions)
- [Supabase guidance on RLS and the Data API request hook](https://supabase.com/docs/guides/api/securing-your-api)
- [Next.js Server Action origin and request size settings](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions)

## Performance measurements

Run `pnpm test:load` with local fixtures. The default run imports 3,000 rows in batches of 100, races eight family requests for four reserved places, issues and accepts 750 personal invitations, performs 900 mixed reads, and checks in 750 guests. Every fifth admission is retried with the original operation ID. Every fifteenth also attempts an extra admission, which must be rejected. The report must match the guest and admission totals. The numbers are request latency as observed by the local test client. Issuance includes multiple requests, and the admission metric includes the scheduled retries and rejections.

| Operation                              | Workers | Baseline p50 / p95 / p99 | After changes p50 / p95 / p99 |
| -------------------------------------- | ------- | ------------------------ | ----------------------------- |
| Import batches                         | 8       | 207 / 366 / 369 ms       | 264 / 523 / 582 ms            |
| Issue and accept                       | 20      | 283 / 466 / 555 ms       | 283 / 484 / 614 ms            |
| Mixed guest, gate and invitation reads | 20      | 94 / 193 / 254 ms        | 80 / 157 / 203 ms             |
| QR admission                           | 20      | 131 / 371 / 513 ms       | 130 / 368 / 613 ms            |

Both runs reconciled 3,004 guests and 750 admissions with zero unexpected failures. Read latency improved in this pair of runs. Import was slower in the second run, and admissions had a higher p99. These single-run results include local workload variation and the overhead of maintaining the search indexes. They do not establish production throughput.

PostgreSQL used the trigram indexes on selective guest and accepted-name searches, with execution times of 2.045 ms and 0.618 ms respectively for the measured queries. Guest pagination now limits records before joining invitation status. The event report computes allocated capacity once and capacity validation aggregates guest usage once. Guest CSV export uses a bounded cursor. Protected reports remain fresh and private. The browser loads QR generation only when an accepted guest displays a pass. Private photos are re-encoded before storage and served directly after access checks. The existing typefaces use local WOFF2 assets. [PostgreSQL trigram index documentation](https://www.postgresql.org/docs/17/pgtrgm.html)

## Product verification

- 15 Vitest unit tests and 27 Supabase integration tests passed. PostgreSQL catalog assertions and three rollback-only checks passed.
- The final Playwright suite passed all 15 scenarios together in 3.7 minutes. The initial run identified two navigation failures from the event overview and one test locator that matched two Somali elements. The overview refresh was removed and the locator was made specific. The affected owner, family invitation and keyboard scenarios passed on rerun.
- The 320 px Somali guest journey used 150 ms latency, 300 kbps down and 100 kbps up in Chrome. It covered opening, replying, and loading the entry QR with reduced motion. The gate test covered denied camera access, invalid and duplicate scans, a dropped response, going offline, reconnecting, and live reporting. The owner test rejects an invalid image before uploading and serving a real WebP.
- The production build passed a separate Chrome checkout check. Strict TypeScript, ESLint and Prettier passed. The dependency audit reported no known npm advisories at moderate severity or higher.

## Readiness and limits

The tested local build is suitable for local acceptance. Public rollout still depends on Phase 19 for hosted configuration, TLS, email delivery, backups and recovery, production monitoring, and an operational review of manual payments. Live WAAFI remains a separate provider integration. Admission requires a connection to the server and serializes competing changes for the same event. Browser tests exercise QR decoding and permission failures with controlled camera frames. Physical phones, assistive technology, real upstream outages and production load remain unverified. Automated axe checks and keyboard navigation were exercised in Chrome. They cover selected screens and do not constitute a full WCAG conformance assessment. English and Somali were exercised in Chrome. Somali wording still needs native speaker review.
