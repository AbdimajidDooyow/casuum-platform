# Event billing and platform administration

The hosted personal preview uses Starter only. Production hides checkout and receipt review, and rejects their server actions. Migration `20261221002300` revokes all four checkout RPCs from API roles, including the service role. Only the verified loopback setup grants them again through `scripts/local-billing.sql`. Run `pnpm test:grants` to verify the hosted permissions in a rolled-back local transaction.

## Local setup

Use `pnpm db:up` for a new checkout or `pnpm db:migrate` for an already running Casuum stack. The local script checks the Compose project and loopback ports, applies migrations, binds the simulator to the local PostgreSQL cluster, and generates types. Keep the local accounts and keys out of Git. Use `pnpm dev` for simulation.

A local owner and an independent administrator are available in the ignored `.casuum-local/accounts.json`. Sign in with separate browser profiles for a two-person review. Open **Event package** from the event. Administrators open **Your account → Administration** or `/en/admin` and `/so/admin`. Platform privileges come from the private administrator list. Profile metadata and event roles do not confer platform privileges.

## What a purchase changes

Each event starts with the free Starter package. Starter must stay active and free. Administrators can change its defaults for new events, add packages, change prices, and hide offers. Starter and the existing local verification offer both retain the pre-billing tools by default. Local sample prices are development fixtures.

- Each purchase is for one event. The owner pays the listed price for each upgrade. There is no subscription or automatic proration.
- The catalog stores integer amounts and a currency code. SOS uses whole shillings. USD, EUR, GBP, KES and AED use hundredths. Enter prices in ordinary currency units. The editor rejects excess precision.
- Seating and multi-guest CSV import are configurable. Upgrades preserve existing tools and must add places or a tool. A feature-only upgrade can use the same limit. Individual guest entry remains available.
- The package limit is the maximum the host can select. Activation keeps the current guest count setting. Choose **Change guest limit** to increase it.
- Catalog revisions prevent stale edits and stale checkout forms. An open payment keeps its package name, price, currency, guest limit and tools even after the catalog changes. Prior purchases retain their recorded limits. The migration uses the catalog names at migration time for older records because earlier payments did not store names.

## Verification and history

**Test a payment** is available in development against the exact local gateway. Choose successful, failed, canceled or pending. Pending tests can be finished later on the same screen. No payment network is contacted.

**Submit for review** records a mobile money reference. For local tests use a unique test reference and never enter credentials. For real manual operations an independent administrator must match the recipient, amount, currency and reference against a trusted merchant record before approving. The app has no provider access to perform that check. A reviewer can reject incorrect references. Owners can withdraw pending submissions. Previously submitted references cannot be reused. No refund or funds transfer is performed by Casuum.

The Payments tab separates manual receipts from simulations. Filter by reference or choose **Needs review**. The administrator cannot approve their own submission or review a simulation. Closed events cannot activate an upgrade. Users can ask for help under **Your account → Get help**. Support replies appear in that same view. The admin workspace also supports event archive and restoration to draft, template pause and resume, and user suspension and restoration. Account status controls exclude platform administrators. Audit history includes the actor, time and affected record.

## Trust boundaries

- Owner and administrator sessions use Supabase Auth. PostgreSQL checks ownership, account status, private administrator membership and row access. Owners see their own payments and transaction records. Event collaborators have no billing permissions.
- The payment row holds the quote and unique reference. The transaction history records submission and a single final result. Event locks serialize checkout, review and withdrawal. A unique request ID, unique reference, and a unique final ledger entry protect retries. Repeated confirmation of the same result is idempotent. Conflicting terminal outcomes fail.
- The simulator requires Next development mode and `http://127.0.0.1:57421`. Its RPC requires the server service role and a matching PostgreSQL cluster identifier in `private.billing_sandbox`. Migrations leave this table empty. Only the verified local setup script binds a cluster. Admin sessions cannot call the simulator RPC. Keep the development stack isolated and never promote local data, local grants, seeds or credentials to production.
- Simulations are labeled on payments and events. They only grant tools on the local development stack. A production build has no simulation controls and rejects simulation actions. Production databases must be provisioned independently through migrations.

## Future WAAFI integration

No live adapter, merchant credentials, API endpoints, callback format or verification scheme are assumed. Before enabling WAAFI:

1. Obtain the official merchant contract, supported currencies and precision, onboarding requirements, sandbox access, and documented authentication, settlement and reversal rules. Agree on reconciliation, disputes, refunds and retention with operations.
2. Implement a server-only adapter for `PaymentProvider` in `src/features/billing/provider.ts`. Keep secrets in a managed server environment. Collect only provider-required payer information and obtain consent. Never collect a mobile money PIN.
3. Add a migration for the real provider and allowed state transitions. Reserve an immutable order with `private.open_payment` before external I/O. Persist a unique provider transaction identifier and deduplicate provider events. Keep network requests outside database locks.
4. Implement provider-authenticated notification handling and status retrieval according to the contract. Check the merchant, order, provider identifier, exact amount, currency and final settlement. Reject replayed or mismatched messages. Browser redirects and client-reported success cannot authorize an upgrade.
5. Use a narrowly granted confirmation RPC to call `private.finish_payment` only after verified settlement. Keep the local simulation guard independent. Reconcile pending or unknown outcomes before any retry that could charge twice. Route unresolved, reversed or disputed transactions to an audited operations workflow.
6. Test signed or otherwise authenticated sandbox notifications, duplicate and out-of-order callbacks, timeouts, amount mismatches, retries, simultaneous confirmations, reconciliation and recovery. Review provider-specific privacy and security controls before live activation.

## Verification

Run `pnpm test:unit`, `pnpm test:db`, and `pnpm test:e2e`. Tests use local accounts and create persistent test records. The additional SQL script checks disabled features, template preservation and the simulator binding within a transaction that rolls back. From the repository root with Docker on PATH, run

```sh
docker exec -i casuum-workspace-dev-db-1 psql -X -U postgres -d postgres -v ON_ERROR_STOP=1 < tests/integration/billing-boundaries.sql
```

In PowerShell use

```powershell
Get-Content -Raw tests/integration/billing-boundaries.sql | docker exec -i casuum-workspace-dev-db-1 psql -X -U postgres -d postgres -v ON_ERROR_STOP=1
```

After `pnpm build`, run `pnpm test:billing:production`. It starts a temporary production server on loopback, opens an existing owner's event in Chrome, verifies that neither checkout channel is available and checks the payment history is unchanged. It also runs read-only checks of both locales and stops only its own server.
