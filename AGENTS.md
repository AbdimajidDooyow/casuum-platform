# Casuum Project Guide

## Product

Casuum is a premium digital invitation and event management SaaS platform, initially targeting Somalia with future international expansion.

The platform enables users to create beautiful digital invitations, organize events, collaborate with family members, manage guests, collect responses, and securely welcome guests through digital entry passes.

Casuum is a real commercial product, not a student project, portfolio application, or demonstration.

Core principle:

**Powerful underneath. Effortless on the surface.**

## Execution Rules

- Follow TASKS.md sequentially and maintain accurate progress.
- Work autonomously without requesting approval for routine development tasks.
- Implement and verify each phase before continuing.
- Do not mark incomplete or untested functionality as complete.
- Do not substitute mock APIs or fake data for real functionality.
- Preserve existing working features.
- Resolve defects that affect subsequent phases.
- Document genuine blockers and continue with independent tasks.
- If execution limits are reached, preserve detailed progress and the next actionable task.
- Do not push to remote repositories or publicly deploy without authorization.
- Do not redesign the existing landing page until the final deferred phase receives explicit approval.

## Technology Stack

### Frontend

- Next.js with App Router.
- React.
- Strict TypeScript.
- Tailwind CSS v4.
- Custom CSS and CSS Modules.
- Motion for React.
- Lucide React.
- Next/font and Next/image.
- Accessible headless UI primitives where necessary.

### Backend

- Supabase.
- PostgreSQL.
- Supabase Auth.
- Supabase Storage.
- Supabase Realtime where appropriate.
- Official Supabase JavaScript and SSR clients.
- SQL migrations and generated TypeScript database types.
- PostgreSQL functions and transactions.

### Supporting Tools

- pnpm.
- Zod.
- React Hook Form where appropriate.
- TanStack Query only when justified.
- Reliable QR generation and browser scanning libraries.
- ESLint and Prettier.
- Vitest.
- Playwright.
- PostgreSQL integration testing.
- k6 or equivalent load testing.

Use stable, mutually compatible versions. Consult official documentation for version-sensitive integrations.

Avoid unnecessary dependencies, additional ORMs, separate backend frameworks, microservices, Redis, and Kubernetes unless justified by actual requirements.

## Architecture

Use a modular monolith architecture.

- `src/app` owns routes, layouts, and metadata.
- `src/components` holds reusable UI components.
- `src/hooks` holds reusable React hooks.
- `src/lib` holds shared utilities and integrations.
- `src/features` holds domain-specific product modules.
- `src/styles` holds global styles and design tokens.
- `src/i18n` holds translation resources and locale configuration.
- `public` holds public assets.
- `supabase/migrations` holds version-controlled database migrations.
- `supabase` holds local infrastructure configuration and development seeds.
- `tests` holds appropriate integration and end-to-end tests.
- `docs` holds technical and operational documentation.

Adapt this structure to the existing repository where appropriate.

Separate presentation, validation, authorization, business logic, and data access.

Avoid premature abstraction and unnecessary architectural complexity.

Use Server Components by default. Add Client Components only where browser APIs, event handlers, or interactive state require them.

## Database and Infrastructure

Docker Desktop is already installed.

Automate the entire local Supabase environment.

- Initialize Supabase through the official CLI.
- Configure unique project identifiers and non-conflicting ports.
- Use isolated containers, networks, and persistent volumes.
- Configure local environment variables automatically.
- Maintain a safe `.env.example`.
- Create and apply all schema changes through SQL migrations.
- Generate TypeScript database types automatically.
- Provide development seed data and isolated test accounts.
- Provide convenient infrastructure management scripts.
- Verify database persistence across normal restarts.

Do not require the owner to manually create tables or execute SQL.

Do not require a hosted Supabase account during local development.

Never modify, stop, reset, or remove infrastructure belonging to other projects.

Never execute global Docker cleanup operations.

Never destroy existing data without explicit authorization.

Database resets are permitted only against verified, disposable Casuum development or test databases.

## Budget

The initial infrastructure budget is zero.

- Use local Docker-backed Supabase during development.
- Prefer free and open-source technologies.
- Do not activate paid services or subscriptions.
- Do not require credit cards.
- Do not require paid messaging, AI, or payment APIs.
- Prepare for affordable managed infrastructure when the product grows.
- Never claim free infrastructure provides unlimited production capacity.

## Product Design

UI quality is a primary product requirement, not an optional enhancement.

Act with the judgment of an exceptional creative director, senior product designer, and frontend engineer.

Create a distinctive, premium, human-designed application that feels professionally art-directed rather than generated from a generic SaaS template.

Use creative freedom to establish a cohesive application design language.

The existing landing page is not the quality benchmark or a permanent design constraint.

Maintain recognizable Casuum branding while allowing the application experience to evolve.

### Visual Standards

- Exceptional typography and visual hierarchy.
- Intentional spacing, alignment, and composition.
- Beautiful custom UI components.
- Thoughtful color relationships.
- Clear and attractive navigation.
- Purposeful motion and micro-interactions.
- Excellent mobile and desktop layouts.
- Carefully designed forms, tables, dialogs, and menus.
- Beautiful loading, empty, error, and success states.
- Consistent craftsmanship across all screens.
- Professionally designed invitation templates.

Use actual HTML, CSS, SVG, and typography for invitation designs.

Create distinct visual identities for different invitation templates rather than superficial color variations.

Use properly licensed real photography only when appropriate.

Do not use AI-generated imagery.

### Anti-AI-Slop Rules

Avoid:

- Generic admin dashboard templates.
- Default component-library aesthetics.
- Repetitive card grids and unnecessary bento layouts.
- Excessive rounded corners.
- Gratuitous gradients and glassmorphism.
- Floating decorative badges.
- Excessive pills and labels.
- Random abstract illustrations.
- Oversized empty headings.
- Excessive charts and meaningless metrics.
- Repeated page compositions.
- Fake testimonials, statistics, and customer logos.
- Decorative animations that slow down real tasks.
- Generic marketing language.

Do not confuse visual complexity with design quality.

Every interface must have a clear purpose and intentionally designed composition.

## User Experience

Casuum must be exceptionally easy to use, including for people with limited technical knowledge or limited English proficiency.

Prioritize simplicity over feature visibility.

- Minimize required steps and fields.
- Use sensible defaults.
- Make common actions immediately accessible.
- Hide advanced settings until needed.
- Avoid mandatory tutorials and lengthy onboarding.
- Avoid complicated navigation.
- Preserve user progress.
- Provide understandable feedback and recovery actions.
- Make the next action obvious.
- Keep optional features optional.

A first-time organizer should be able to create an event and begin inviting guests without reading instructions.

Guests must never need an account to open invitations, respond, or display their entry passes.

Gate staff must be able to operate the admission interface quickly with minimal training.

Use everyday language:

- Guest limit, not attendee allocation.
- Guest replies, not RSVP analytics.
- Your team, not collaborator management.
- Event details, not event configuration.
- Send invitation, not distribute credential.
- Welcome guest, not execute check-in.
- Guest list is full, not capacity threshold exceeded.

Never expose technical errors or implementation terminology to ordinary users.

## Internationalization

Support English and Somali throughout the core product.

- Centralize translation resources.
- Use natural, understandable wording.
- Flag uncertain Somali translations for human review.
- Support locale-aware dates, times, numbers, and currencies.
- Default event timezone to Africa/Mogadishu.
- Store timestamps consistently in UTC.
- Support future languages without unnecessary architectural changes.

Optimize for affordable Android devices and slower internet connections.

## Roles and Permissions

Implement secure event-scoped authorization.

### Event Owner

Controls event details, invitation design, capacity, collaborators, guest management, attendance, and billing.

### Co-organizer

Manages authorized event operations within assigned permissions.

### Family Member / Inviter

Creates and manages personalized invitations within a specific guest allowance and views authorized guest information.

### Gate Staff

Accesses assigned event admission tools, guest lookup, QR scanning, and authorized admission operations.

### Guest

Accesses only their personalized invitation, response options, and entry pass without an account.

### Platform Administrator

Accesses protected platform management, billing verification, support, and audit tools.

Enforce permissions through trusted server logic and PostgreSQL policies.

Never rely solely on hidden UI controls for authorization.

## Core Business Rules

### Event Capacity

- Total allocated capacity must not exceed event capacity.
- Inviters must not exceed their assigned allowance.
- Owner-created invitations must respect reserved allowances.
- Capacity is counted by permitted attendees, not simply invitation records.
- Capacity cannot be reduced below existing allocations or commitments.
- Allowances cannot be reduced below committed usage.
- Additional guest approvals must respect available capacity.
- Revocation must release only eligible unused capacity.
- Concurrent operations must not violate these rules.

Use PostgreSQL transactions, locking, constraints, and appropriate database functions.

### Personalized Invitations

- Generate high-entropy, unguessable invitation credentials.
- Protect private guest and event information.
- Support secure credential revocation and replacement.
- Do not expose credentials through logs or analytics.
- Do not confuse sharing initiation with confirmed delivery.
- Guests do not need accounts.

### Event Admission

- Validate invitations against the correct event.
- Support partial group admission.
- Prevent duplicate and excessive admissions.
- Make admission operations atomic and idempotent.
- Preserve admission history.
- Restrict and audit manual corrections.
- Never trust browser-provided admission counts.
- Do not claim offline verification succeeded without authoritative validation.

A copied QR code must not allow admission beyond its permitted count. Possession of a valid QR code does not independently establish guest identity.

### Payments

- Use configurable pay-per-event packages.
- Store exact monetary amounts and explicit currencies.
- Begin with secure manual mobile money verification.
- Restrict payment approval to authorized personnel.
- Prevent duplicate payment processing.
- Enforce package entitlements server-side.
- Never invent payment provider APIs or credentials.
- Never simulate real payment success in production.

## Database Standards

Use normalized PostgreSQL schemas appropriate to the business domain.

- Primary keys and foreign keys.
- Unique and check constraints.
- Appropriate deletion restrictions.
- Efficient indexes.
- Consistent timestamps.
- Event and tenant isolation.
- Row Level Security.
- Storage authorization policies.
- Transactional business operations.
- Protected audit and admission history.

Keep important business relationships in relational columns.

Use JSONB only for appropriate flexible data such as validated invitation design configurations.

Store photos and uploaded assets in object storage rather than PostgreSQL.

Migrations are the authoritative source of database structure.

## Security

- Enforce least-privilege access.
- Validate all untrusted inputs.
- Protect against XSS, injection, CSRF where applicable, and enumeration.
- Enforce authorization for every sensitive operation.
- Implement rate limiting and abuse protection.
- Protect invitation credentials and private guest data.
- Validate file types and upload sizes.
- Protect privileged SQL functions and restrict execution permissions.
- Keep service-role credentials exclusively on trusted servers.
- Keep secrets out of Git and client bundles.
- Prevent cross-user and cross-event data exposure.
- Protect financial, admission, and audit records.
- Avoid logging sensitive information.
- Provide appropriate data export and deletion workflows.

Test security boundaries using real authenticated and unauthenticated database requests.

## Performance and Scalability

Build for measured scalability rather than hypothetical unlimited capacity.

- Use server-side pagination, filtering, and sorting.
- Index common database queries.
- Avoid N+1 queries.
- Use database-side aggregation.
- Use appropriate connection management.
- Avoid loading complete large guest lists into browser memory.
- Cache public data safely.
- Prevent private data leakage through caching.
- Optimize images, fonts, and client bundles.
- Use real-time subscriptions selectively.
- Implement idempotent operations.
- Bound bulk operations.
- Handle temporary network and infrastructure failures gracefully.

Load-test realistic event workloads and concurrent invitation and admission operations.

Document measured results, hardware constraints, and known limits.

## Coding Standards

- Use strict TypeScript.
- Use explicit types at shared boundaries.
- Validate unknown data before use.
- Use the `@/` alias for cross-directory imports.
- Prefer clear, maintainable implementations.
- Extract shared code when concrete reuse exists.
- Avoid oversized components and duplicated business logic.
- Use pnpm and maintain the lockfile.
- Use semantic HTML and appropriate native controls.
- Keep dependencies justified and minimal.
- Do not leave non-functional controls or unfinished core pages.

## Accessibility

Aim for WCAG 2.2 AA.

- Semantic landmarks and logical headings.
- Accessible form labels.
- Keyboard navigation.
- Visible focus indicators.
- Appropriate contrast.
- Accessible dialogs and dynamic feedback.
- Comfortable touch targets.
- Reduced-motion support.
- Alternative guest lookup methods for QR scanning.
- Responsive layouts that accommodate long names and translated text.

## Testing

Implement meaningful tests throughout development.

Cover:

- Authentication and protected routes.
- Role permissions and RLS.
- Cross-event data isolation.
- Event creation.
- Invitation customization and publishing.
- Guest management.
- Family invitation allowances.
- Concurrent capacity enforcement.
- Personalized invitations.
- Guest responses.
- Simultaneous QR admissions.
- Partial and duplicate admissions.
- Payment verification and entitlements.
- Storage authorization.
- Error handling and mobile workflows.

Use actual PostgreSQL integration tests for critical database business rules.

Use Playwright for complete end-to-end user journeys.

Never claim tests passed if they were not executed.

## Visual Quality Assurance

Code completion is not design completion.

Inspect actual rendered application screens in a browser.

Review representative mobile, tablet, laptop, and desktop viewports.

Evaluate:

- Typography.
- Composition.
- Spacing.
- Visual hierarchy.
- Navigation.
- Clarity and usability.
- Mobile interactions.
- Design consistency.
- Loading and error states.
- Accessibility.
- Invitation design quality.

Identify and directly improve anything that looks generic, artificial, poorly proportioned, or unnecessarily complicated.

Perform meaningful visual refinement passes.

If browser inspection is unavailable, document the limitation honestly.

## Documentation

Maintain:

- AGENTS.md
- TASKS.md
- README.md
- .env.example
- docs/architecture.md
- docs/database.md
- docs/business-rules.md
- docs/security.md
- docs/development.md
- docs/testing.md
- docs/deployment.md
- docs/backup-and-recovery.md
- docs/known-limitations.md

Document actual implementations, startup commands, migration workflows, testing procedures, deployment requirements, and operational limitations.

## Definition of Done

A feature is complete only when:

- It works with real database data.
- Its permissions and business rules are enforced.
- Its interface is attractive, responsive, and easy to use.
- Loading, empty, error, and success states are handled.
- Appropriate tests pass.
- Relevant documentation is updated.

Before final delivery, verify linting, formatting, type checking, automated tests, production build, and critical end-to-end workflows.

Report factual results and remaining limitations.

Casuum must achieve both exceptional design and reliable engineering. Neither is a substitute for the other.

## Creative Identity and Design Philosophy

Casuum is a contemporary, expressive technology brand that celebrates bringing people together.

Our design philosophy:

- Warm, but not sentimental.
- Artistic, but not ornamental.
- Playful, but not childish.
- Bold, but not overwhelming.
- Professional, but not corporate.
- Somali-inspired, but not overly themed.
- Sophisticated, but not obsessed with luxury.
- Simple to use, but never visually boring.
- Interactive, but never distracting.
- Distinctive, but never unnecessarily complicated.

Design with personality, purpose, balance and exceptional craftsmanship.

Use expressive typography, intentional colors, original compositions, meaningful interactions and beautiful product visuals.

Avoid both extremes: sterile minimalism and overwhelming maximalism.

Do not confuse simplicity with emptiness, creativity with decoration, or sophistication with luxury.

Make the product itself the primary visual experience.

Every screen should feel intentionally designed by a talented human who understands the brand, the customer and the purpose of the interface.

Apply this philosophy consistently across the landing page, invitation templates, design studio, application workspace and guest experience.
