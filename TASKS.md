# Casuum Development Tasks

## Phase 00 — Frontend Foundation

- [x] Initialize the App Router project and local Git repository.
- [x] Configure strict TypeScript, Tailwind CSS v4, CSS Modules, ESLint, and Prettier.
- [x] Prepare source and asset directories and document development conventions.
- [x] Verify installation, development serving, type checking, linting, formatting, and production build.

## Phase 01 — Landing Page

- [x] Establish the initial brand identity, palette, and typography.
- [x] Build the invitation collection, interactive planning walkthrough, and sample guest flows.
- [x] Review desktop, tablet, and mobile layouts.
- [x] Verify linting, formatting, type checking, and production build.
- [x] Final landing page redesign — see Phase 20.

## Phase 02 — Infrastructure and Database

- [x] Inspect the existing project and development environment.
- [x] Initialize local Supabase using Docker Desktop and Supabase CLI.
- [x] Configure isolated containers, ports, networks, and persistent storage.
- [x] Configure local environment variables and `.env.example`.
- [x] Design a scalable PostgreSQL database schema.
- [x] Implement version-controlled SQL migrations.
- [x] Implement foreign keys, constraints, indexes, and database functions.
- [x] Configure Row Level Security and storage policies.
- [x] Generate TypeScript database types.
- [x] Create development seed data and test accounts.
- [x] Automate database startup, shutdown, migrations, and type generation.
- [x] Verify database persistence and service connectivity.

Phase 02 verification on 14 December 2026 used PostgreSQL 17 and four real Supabase Auth accounts. The Casuum-only Compose stack preserved its seeded event across a stop and start. Windows showed loopback-only listeners on 57421, 57422, and 57424. The integration suite passed its four scenarios, including simultaneous admission, capacity reservations, and private storage. The original CLI bootstrap volumes are retained offline.

## Phase 03 — Application Design System

- [x] Establish an original, premium application visual identity.
- [x] Design responsive application layouts and navigation.
- [x] Create typography, color, spacing, and motion systems.
- [x] Build accessible, custom UI components.
- [x] Design forms, tables, dialogs, menus, and notifications.
- [x] Design loading, empty, error, and success states.
- [x] Establish English and Somali translation infrastructure.
- [x] Review rendered components on desktop and mobile.

## Phase 04 — Authentication and Onboarding

- [x] Implement Supabase registration and login.
- [x] Implement email verification and password recovery.
- [x] Implement secure sessions and protected routes.
- [x] Create simple, welcoming onboarding.
- [x] Implement profile management and account settings.
- [x] Implement language preferences.
- [x] Implement logout and account deletion workflows.
- [x] Verify authentication and authorization boundaries.

On 14 December 2026 the local Chrome account journey passed registration, Mailpit confirmation, profile and language updates, logout, recovery, keyboard dialog dismissal, account closure and a refused sign-in for the closed account. Browser checks passed at 320, 390, 768, 1280 and 1440 pixels. The local Supabase integration suite passed all four scenarios. Human review of Somali wording is pending.

## Phase 05 — Event Workspace

- [x] Build a premium, approachable application home.
- [x] Implement a simple three-step event creation experience.
- [x] Support weddings, engagements, birthdays, graduations, dinners, corporate events, conferences, and other occasions.
- [x] Implement event details, venue, date, time, timezone, and capacity.
- [x] Implement event-specific navigation.
- [x] Support draft, published, completed, canceled, and archived events.
- [x] Implement event editing and management.
- [x] Display meaningful event progress and next actions.

## Phase 06 — Invitation Templates

- [x] Establish a reusable invitation rendering architecture.
- [x] Create at least 20 original, professionally designed templates.
- [x] Include diverse styles and occasion categories.
- [x] Build a premium template browsing experience.
- [x] Implement template categories, filters, and previews.
- [x] Ensure invitation designs work beautifully on mobile.
- [x] Implement template versioning.
- [x] Protect existing published invitations from template changes.

## Phase 07 — Invitation Design Studio

- [x] Build an intuitive, template-based customization studio.
- [x] Implement live invitation previews.
- [x] Support editable text, colors, curated fonts, photos, and event details.
- [x] Support optional invitation sections.
- [x] Implement automatic draft saving.
- [x] Implement reset and change recovery.
- [x] Implement mobile and desktop previews.
- [x] Implement invitation publishing.
- [x] Validate uploaded assets and invitation configurations.

On 15 December 2026 Chrome checked all 20 templates at 320 px with long invitation text. The studio verified both proof sizes and checked the layout at 768 px and 1366 px.

## Phase 08 — Guest Management

- [x] Implement individual and bulk guest creation.
- [x] Implement guest editing and removal with history protection.
- [x] Implement guest groups and contact details.
- [x] Support permitted attendee counts and additional guests.
- [x] Implement server-side search, sorting, filtering, and pagination.
- [x] Implement CSV import with validation and preview.
- [x] Implement CSV export and duplicate detection.
- [x] Track invitation, response, and attendance statuses.
- [x] Build an excellent mobile guest management experience.

On 15 December 2026 Chrome verified search by contact, reply filtering, sorting, pagination, editing, and removal on a 320 px viewport. The Supabase integration suite verified event and role isolation, invitation creation and revocation, and preservation of reply and admission counts after removal. Earlier links with incomplete historical metadata display as 'Earlier link on file'.

## Phase 09 — Family Collaboration and Permissions

- [x] Implement event owner, co-organizer, inviter, gate staff, and platform administrator roles.
- [x] Implement secure collaborator invitations.
- [x] Implement individual guest invitation allowances.
- [x] Allow family members to create personalized invitations within their assigned limits.
- [x] Display allocated, used, and remaining allowances.
- [x] Implement allowance adjustments and unused capacity transfers.
- [x] Implement collaborator access revocation.
- [x] Enforce event capacity and invitation allowances atomically in PostgreSQL.
- [x] Prevent simultaneous requests from exceeding available capacity.
- [x] Verify role permissions and cross-event data isolation.

## Phase 10 — Digital Invitations and Sharing

- [x] Generate secure, unique personalized invitation links.
- [x] Build beautiful, account-free guest invitation pages.
- [x] Implement personalized guest names and attendee limits.
- [x] Implement tasteful interactive invitation reveals.
- [x] Implement WhatsApp sharing.
- [x] Implement link copying and native device sharing.
- [x] Implement downloadable invitation representations.
- [x] Implement invitation revocation and credential replacement.
- [x] Track actual invitation activity without fabricating delivery status.
- [x] Protect guest privacy and private event information.

## Phase 11 — Guest Responses

- [x] Implement account-free attendance confirmation.
- [x] Implement acceptance and decline responses.
- [x] Support permitted attendee counts.
- [x] Implement additional guest requests and organizer approval.
- [x] Support response changes and deadlines.
- [x] Provide accurate guest response summaries.
- [x] Enforce capacity rules for additional attendees.

On 15 December 2026 the local PostgreSQL suite verified email-bound team codes, role isolation, and concurrent transfers and guest writes. It also checked link replacement, first-open tracking, revocation, response deadlines, and rejection of extra places above either capacity limit. Chrome exercised a family invitation and an account-free reply with organizer approval. Actual message delivery and the operating system’s native share chooser are outside the browser test.

## Phase 12 — Digital Passes and Event Admission

- [x] Generate secure QR-based entry passes.
- [x] Build a dedicated mobile-first gate staff interface.
- [x] Implement camera-based QR scanning.
- [x] Implement manual guest lookup.
- [x] Validate invitation status, event, and remaining admissions.
- [x] Support partial group admission.
- [x] Prevent duplicate and excessive admission using database transactions.
- [x] Implement idempotent check-in operations.
- [x] Implement real-time attendance updates.
- [x] Implement permission-controlled, auditable admission corrections.
- [x] Handle unstable internet connections and failed requests.
- [x] Verify simultaneous scanning and admission integrity.

On 15 December 2026 Chrome verified QR decoding from browser camera frames, denied camera permission, invalid passes, partial and duplicate scans, recovery after a lost response, and live attendance in a second browser context. Real PostgreSQL requests verified concurrent admissions and owner-only corrections with an audit record. Physical camera hardware was outside the browser test. The local load run recorded all 30 admissions with 10 concurrent workers and verified the final total.

## Phase 13 — Seating and Notifications

- [x] Implement optional seating groups and table management.
- [x] Implement guest seating assignments.
- [x] Enforce seating capacity.
- [x] Implement seating search and export.
- [x] Implement useful in-app notifications.
- [x] Implement relevant event activity history.
- [x] Use real-time updates selectively.

Chrome verified seating assignment, table search, CSV export, and notifications for extra-place requests. PostgreSQL rejected concurrent overbooking, out-of-event access, and changes that would shrink or remove occupied tables.

## Phase 14 — Analytics and Reporting

- [x] Implement accurate event capacity reporting.
- [x] Display invited, confirmed, declined, and admitted attendee counts.
- [x] Display remaining capacity and expected arrivals.
- [x] Implement attendance reporting by inviter.
- [x] Implement useful response and attendance trends.
- [x] Implement database-side aggregation.
- [x] Implement report exports.
- [x] Verify all reported metrics against actual database records.

The report and CSV share one database snapshot per request. Integration tests reconciled the summary and daily activity with guest records and the admission ledger, including removed guests and corrections. Reply history before this migration contains the last stored reply per invitation.

## Phase 15 — Billing and Monetization

- [x] Implement configurable pay-per-event packages.
- [x] Implement package prices, capabilities, and guest limits.
- [x] Implement event entitlements.
- [x] Implement manual mobile money payment verification.
- [x] Implement payment approval and rejection.
- [x] Implement payment history and billing records.
- [x] Prevent duplicate payment processing.
- [x] Prepare future payment provider integration interfaces.
- [x] Keep development payment simulations isolated from production.

On 16 December 2026, the local Supabase and Chrome tests covered independent manual approval and rejection, all four simulator outcomes and payment history. Eight simultaneous confirmations produced one activation and one final transaction. A pending order retained its original price and limit after a catalog change. Rollback checks verified disabled tools, a feature-only upgrade, and rejection of service-role simulation without the local cluster binding. A separate Chrome check against the production build found manual review and no simulator controls. WAAFI remains a future integration. See [Event billing](docs/billing.md).

## Phase 16 — Platform Administration

- [x] Build a secure platform administration workspace.
- [x] Implement user and event administration.
- [x] Implement template administration.
- [x] Implement package and pricing management.
- [x] Implement payment verification tools.
- [x] Implement account status management.
- [x] Implement customer support tools.
- [x] Implement platform audit and operational visibility.
- [x] Verify privileged access and administrator permissions.

On 16 December 2026, the local suite passed 15 unit tests, 24 Supabase integration checks and 13 Chrome scenarios. The expanded billing and admin rerun also passed, including SOS pricing, receipt rejection, account suspension and restoration, support replies, event restoration and audit history. PostgreSQL checks covered protected accounts, denied directory access, payment isolation, concurrent review and withdrawal, and template pausing without changing published editions. Browser reviews included 320, 390, 768, 1280, 1366 and 1440 px. Somali wording still needs human review.

## Phase 17 — Security and Performance

- [x] Audit authentication and authorization.
- [x] Audit all Row Level Security and storage policies.
- [x] Verify cross-user and cross-event isolation.
- [x] Audit invitation credentials and public endpoints.
- [x] Implement rate limiting and abuse protection.
- [x] Verify file upload security and input validation.
- [x] Audit database transactions and concurrency.
- [x] Optimize database indexes and query patterns.
- [x] Verify pagination, aggregation, and caching.
- [x] Optimize images, fonts, client bundles, and rendering.
- [x] Execute realistic load and concurrency tests.
- [x] Document measured performance and limitations.

On 16 December 2026 the audit checked 22 live RLS and Storage policies, role grants, payment isolation, authenticated operations and guest credentials. The fixes bound admission retries to the original request, added abuse limits, kept payment limits atomic across events, scoped the event book, and improved guest search, capacity calculations and realtime refresh behavior. Both local load runs reconciled 3,004 guests and 750 admissions. See the [security and performance audit](docs/security-performance-audit.md) for measurements and limits.

## Phase 18 — Complete Product Verification

- [x] Execute unit tests.
- [x] Execute PostgreSQL integration tests.
- [x] Execute complete Playwright end-to-end workflows.
- [x] Verify all user roles and permission boundaries.
- [x] Test failure scenarios and edge cases.
- [x] Verify English and Somali interfaces.
- [x] Review actual rendered screens at mobile, tablet, and desktop sizes.
- [x] Address visual and usability issues found in review within the requested scope.
- [x] Verify accessibility and reduced-motion support.
- [x] Verify linting, formatting, strict TypeScript, and production build.
- [x] Resolve critical defects before declaring completion.

Verification on 16 December 2026 passed 15 unit tests, 27 Supabase integration tests, the SQL policy audit and three rollback checks. After the fixes and targeted reruns, all 15 Chrome scenarios passed together in one full run (3.7 minutes). The browser tests included camera fallback, a lost admission response, offline recovery, invalid image rejection, and a 320 px Somali invitation with reduced motion on a throttled connection. Review covered 320 to 1440 px. The production build, production payment isolation check, strict type check, lint and formatting passed. Major design work remains deferred. Phase 19 still covers deployment readiness. Physical device and assistive technology checks and human review of Somali wording remain open limitations.

## Phase 19 — Deployment Readiness

On 22 December 2026, Vercel and GitHub confirmed automatic release of 2d1a118 and a successful HTTPS check. The public Chrome check then exposed a Somali invitation hydration mismatch. Server and client dates are now formatted consistently when Chrome lacks Somali locale data. The public probe also verifies DNS and TLS. The workstation separately timed out during TCP connection to the Vercel edge despite successful DNS resolution. Track reachability from that network independently of the public runner.

On 21 December 2026 the owner approved a personal, non-commercial public preview and automatic releases from verified main. Paid infrastructure remains out of scope. The [deployment guide](docs/deployment.md) covers the dedicated Supabase Free organization, Vercel Hobby project and GitHub production environment. The first branch run passed all checks, including 31 browser scenarios, and skipped publishing. Hosted checks verified 23 migrations, RLS, private assets, disabled checkout and no seeded records. The [recovery guide](docs/backup-and-recovery.md) documents rollback and the open populated restore drill. The initial remote build caught an upload exclusion affecting the app?s Supabase client. The corrected root-only rule passed a dry upload check of 174 files. CI now validates the Vercel file list before every build. The first HTTPS release of revision 6467685 passed public smoke checks after promotion. Retrying the release job reused the same build. The workflow now checks the actual production domain mapping before skipping promotion. See the delivery workflow for the current main revision and live smoke result.

- [x] Prepare production environment configuration.
- [x] Document hosted Supabase setup and migration procedures.
- [x] Document production authentication and storage configuration.
- [ ] Implement and verify database backup and recovery procedures.
- [x] Prepare application deployment configuration.
- [x] Document startup, shutdown, and maintenance commands.
- [ ] Document architecture, business rules, security, and testing.
- [x] Document known limitations and external requirements.
- [ ] Produce a factual final implementation report.
- [x] Await explicit authorization before cloud deployment or paid infrastructure.

## Phase 20 — Final Landing Page Redesign

The owner explicitly authorized the public page independently of Phase 19. Deployment readiness remains open.

- [x] Establish an exceptional final creative direction.
- [x] Redesign the public landing page using actual product experiences.
- [x] Showcase real invitation templates and application functionality.
- [x] Refine branding, typography, composition, and motion.
- [x] Verify responsive design, accessibility, and performance.

The 17 December 2026 [public redesign](docs/landing.md) replaces the coastal scene with a draggable CSS 3D fan and GSAP ScrollTrigger. Four sample covers are specific to the public page. Opening a card shows its actual studio template. The bilingual walkthrough personalizes sample content locally.

Five landing-page Chrome scenarios passed, including all 20 designs, keyboard and mouse interaction, guest replies, WhatsApp link privacy, reduced motion, unavailable artwork and automated accessibility checks. Browser reviews covered 320–1440 px. The production run verified the mobile preview, postcard, touch swipe, scroll animation, registration link and signed-out redirect. All 15 unit tests, lint, strict TypeScript and the production build passed.

Two local Chrome measurements with 4× CPU slowdown, 150 ms latency and 1.6 Mbps download recorded 341–386 kB transferred at the measurement point, 3.28–4.84 s largest contentful paint and zero layout shift. Slow connections remain a limitation. Physical Android devices, assistive technology, native Somali review and actual WhatsApp delivery remain unverified.

The follow-up homepage update introduces personal links throughout the English and Somali copy. The guest reply and host list sections share a local example. A reply changes the visible guest status and filter counts without sending data. Preview links include only the public template and language. WhatsApp remains optional.

All seven landing-page Chrome scenarios passed, including clipboard success and denial, the reply-to-list flow, filtering, mobile navigation and automated accessibility checks. Screenshot reviews covered 320–1440 px. All 15 unit tests, linting, changed-file formatting, strict TypeScript and the production build passed. Performance figures above refer to the earlier redesign.

The “How it works” section now explains invitation design, personal links and guest admission in three connected ticket panels. The section has no form or accordion. Name entry remains available in the separate invitation preview. Chrome reviews covered English and Somali layouts from 320 to 1440 px. All eight landing-page browser tests passed, including the new check for a fully visible workflow, along with 15 unit tests, ESLint and the production build.

The landing page footer closes with a decorative envelope holding the Silk Knot invitation and a full-width Casuum wordmark. The card rises into view once on scroll, with a static presentation for reduced-motion visitors. Invitations, How it works, Guest replies and FAQs each link to their section. The local Chrome suite checks all four destinations on desktop and on a 320 px screen with touch and reduced motion.

The hero now reveals each headline word through a mask, then draws the existing underline. The sequence plays once on load and respects reduced motion. The headline keeps its original layout and remains readable without JavaScript.

## Application experience redesign

The application now uses the landing page’s Manrope type, violet palette, invitation artwork, and restrained motion. Event overviews show actions by role. The invitation studio separates the preview from editing, and guest lists put replies and the inviter’s remaining places close to the relevant actions. Admission offers large count controls alongside QR scanning and search. This work also covers sign-in, accounts, seating, reports, billing, and administration.

Chrome visual reviews covered mobile, tablet, and desktop layouts from 320 to 1440 pixels. Automated accessibility checks covered English and Somali sign-in and a Somali guest invitation on a throttled connection. Physical Android and assistive technology testing remain open.

The December 19 verification passed 15 unit tests, 27 database integration tests, ESLint, Prettier, strict TypeScript, and the Next.js production build. The production checkout test confirmed that the manual review form is available and simulation controls are absent.

## Creative studio

This requested work proceeds independently of deployment readiness. Keep the landing page composition and existing editions intact.

- [x] 1. Version the design document, protect concurrent saves and scope gallery access to pinned editions. The local database test covered racing edits, cross-event denial, pinning and revocation.
- [x] 2. Build editable art collections, shared rendering, text fitting and image export.
- [x] 3. Deliver quick and blank starts, direct manipulation, contextual tools, design assistance and recovery.
- [x] 4. Share opening, animation, music, countdown, gallery and reply presentation between preview and guests.
- [x] 5. Verify on local Supabase and Chrome, refine rendered layouts and document measured results and limits.

## Invitation library expansion

- [x] Index templates by event occasion and style, preserving existing keys and editions.
- [x] Create and review three distinct editable templates in each of the 18 styles for all eight occasions.
- [x] Add occasion-scoped browsing, accurate lazy previews and a separate scratch start.
- [x] Verify coverage, filtering, customization, persistence and responsive rendering.

The [Studio guide](docs/creative-studio.md) covers 432 new occasion editions and 20 original designs. On December 19, 2026, 29 unit tests, 28 database tests, lint, formatting, TypeScript and the production build passed. The Chrome run passed 19 of 20 selected scenarios. The mobile guest-list test timed out during search. After adding a wait for the filtered list and refining four compositions, all five Studio and guest scenarios passed together. Checks used local Supabase and browser viewports from 320 to 1440 pixels. Physical device testing and native Somali review remain open.
