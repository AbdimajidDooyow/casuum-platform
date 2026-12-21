# Casuum

Casuum is a digital invitation and event management platform with a Next.js app and local Docker-backed Supabase.

## Setup

Use Node.js 24 (also compatible with 22.13+) and the pnpm version pinned in `package.json`. If pnpm is unavailable, run `npx --yes pnpm@12.28.0 --version` to check the pinned CLI, then use `npx --yes pnpm@12.28.0` in place of `pnpm` below.

```sh
pnpm install --frozen-lockfile
pnpm db:up
pnpm dev
```

Start Docker Desktop before running `pnpm db:up`. For an existing running stack, apply new migrations with `pnpm db:migrate`. Open [localhost:3000](http://localhost:3000).

## Hosted personal preview

[Delivery and maintenance](docs/deployment.md) covers the Vercel Hobby project, separate Supabase Free database, GitHub environment, required checks, migration review, release and smoke tests. See [Recovery](docs/backup-and-recovery.md) before changing live data. Production checkout is disabled. Organizer email is limited to Supabase organization members. Guests need no account.

## Billing and administration

Owners can open **Event package** to compare upgrades, submit an existing receipt or test a simulated payment in local development. A platform administrator can open **Your account → Administration** to review receipts, edit packages and prices, manage people, events and templates, answer support requests and inspect the audit history.

See [Event billing and platform administration](docs/billing.md) for local accounts, security boundaries, test commands and the remaining WAAFI requirements. No live payment provider is connected.

## Checks

| Command             | Purpose                                                   |
| ------------------- | --------------------------------------------------------- |
| `pnpm typecheck`    | Generate Next.js route types and check strict TypeScript. |
| `pnpm lint`         | Check lint rules and fail on warnings.                    |
| `pnpm format:check` | Check formatting. Use `pnpm format` to apply it.          |
| `pnpm build`        | Create a production build.                                |
| `pnpm start`        | Serve the production build locally.                       |

Routes live in `src/app`, global styles in `src/styles`, and shared code in `src/components`, `src/hooks`, and `src/lib`. Static assets go in `public`. See [AGENTS.md](./AGENTS.md) for project conventions and [TASKS.md](./TASKS.md) for the backlog.

## Landing page previews

Choose **Open a sample** on `/` to try a guest reply, or browse the studio templates with the arrows, keyboard or a swipe. The language menu switches between English and Somali. A sample acceptance makes a downloadable postcard in the browser. Copy a public design link from a preview or share it on WhatsApp. Only the design and language travel with the link. The **Guest replies** demo shows how a sample reply changes the host’s list. Previews never save replies, create events or issue valid passes.

Run `pnpm test:e2e tests/e2e/landing.spec.ts` to check the public experience. See [landing page notes](docs/landing.md) for art direction and implementation details.

## Invitation studio and guest list

Choose **Invitation** on an event to browse designs for that occasion. Use **All Styles**, choose one of 18 styles, or select **Start from Scratch**. The [studio guide](docs/creative-studio.md) covers the gallery, editing, keyboard shortcuts, image limits, publication and verification. The expanded library uses the existing studio migration and requires no new database setup.

- The studio offers a narrow mobile proof and a wider desktop proof of the current draft. Draft edits save automatically, and publishing creates a separate edition for new guest links.
- Search guests by name, contact, or group, then filter by reply or sort by name or date added. The guest list shows link status, replies, and admissions separately. Link creation records a credential, while delivery takes place through the sharing channel.
- Removing a guest disables their link and entry pass and moves the record to **Removed guests** with its reply and admission counts. Existing links without per-guest issue or revocation metadata display **Earlier link on file** until a host creates or revokes the link.

## Team invitations and guest replies

Owners invite team members with a seven-day code bound to the recipient’s verified email. A family inviter sees their remaining guest places above their guest list. Owners can move unused places between active family inviters in one transaction, and removing team access preserves existing guest records.

Guest links open without an account. WhatsApp prepares a message for the host to send, while clipboard and device sharing offer other ways to pass on the same link. Casuum records the first time each issued link is opened. Replacing or revoking the link also invalidates its entry pass. Guests can download a standalone HTML invitation with the event details, which they can print or save as PDF. The file omits the private link, entry pass, and uploaded photo.

Guests can accept, decline, and change their replies before the event’s reply deadline. Extra places require organizer approval and count toward the inviter’s allowance. After approval, the guest can update the number coming within the new limit.

## Admission, seating, and reports

- Gate staff can scan a Casuum QR pass or find a guest by name. Check the party on screen, then confirm how many people are arriving now. A camera needs permission and a secure browser context such as HTTPS or localhost.
- A failed connection leaves the check-in unconfirmed. Keep the gate screen open and use **Retry this check-in** after reconnecting. The retry uses the original request ID so PostgreSQL can confirm a recorded admission without counting it twice. Owners can subtract an incorrect count and must give a reason.
- Seating is optional. Give tables an optional section, such as Terrace, then place guest groups at tables. The available seats are based on each group’s permitted size. A table can only be removed when empty. Seating CSV exports use the current guest or table search.
- The event workspace flags extra-place requests and groups that still need tables. The report counts active invitations and replies, preserves admitted guests in the attendance totals after removal, and includes corrections. Daily trends use the event’s time zone. Before reply history was introduced, only the last stored reply per invitation can be included.
