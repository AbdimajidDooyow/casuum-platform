# Invitation studio

Open **Invitation** as the event owner or a co-organizer. Closed events are read-only. An existing original invitation keeps its layout until the organizer chooses **Edit in studio**. That choice starts an editable reinterpretation with the existing wording and cover photo. Undo restores the previous version during the editing session.

## Working on an invitation

- **Design** opens the collection for the occasion chosen at event creation. **All Styles** groups the choices by style. Pick a style in the list or use **Expand gallery** to compare larger proofs. Choose a design to apply it. Undo restores the previous draft.
- A template change replaces the layout, fonts, colors and custom layers. The headline, message, venue visibility, cover photo, guest gallery, music and countdown carry over. Photographic designs use editable frames with occasion artwork until you supply a cover photo.
- **Start from Scratch** creates blank paper without a cover. **Place event details** adds editable text bound to the event. This also works if all templates for this occasion are paused.
- **Add** searches original SVG artwork, paper texture, type pairings and palettes. Choose a pairing or palette to restyle unlocked layers. Select **Add text** to add a free text box. Its source can also be the event title, date, time, venue, occasion, message or guest name.
- Drag to move. The upper handle rotates and the lower handle resizes. Hold Shift to resize proportionately or rotate in 15-degree increments. Alt temporarily releases snapping. Enable **Safe area** for a 30-unit inset. Snap lines indicate centers, edges and equal gaps. The controls on **Edit** also accept numbers.
- **Layers** lists the front layer first. Check multiple items to group them, or Shift-click on the artwork. Open **Edit** to lock, reorder, duplicate or delete. Unlock from the layer list. Arrow keys move a selection one unit and Shift moves ten. Delete or Backspace removes it. Escape clears it. Ctrl or Cmd with D duplicates, S saves, Z undoes, and Shift+Z redoes. Text inputs retain browser shortcuts.
- **Layout suggestions** checks text boxes for overlap, margins and contrast with the paper. Review these suggestions before applying changes. Checks use rectangular bounds and solid colors. Photos, transparency, gradients, rotations and underlying artwork can change readability. Long copy automatically shrinks to fit. Check the size at phone width.
- Use **Design** to add a cover photo. **Guest** accepts up to six gallery photos. Select a frame and choose a source, mask and crop. Position values run from 0 to 1. Every gallery image is visible to recipients. Removing an image also removes frames that use it. Files stay in private storage so older editions keep working.
- **Guest** also controls the envelope, seal, opening effect, countdown and music. The two original Web Audio melodies require a guest tap. Set each layer's animation in **Edit**. The preview uses a sample guest name and one invited place. It never records an open, sends a reply or creates a pass.
- **PNG** exports a static 1200 × 1680 image. The guest download includes the recipient's name where a guest field was inserted. The existing HTML download is a separate plain-text-style keepsake. Neither download carries a live QR pass. Guests use the personal link for replies and entry.

## Library

Studio has 54 design families, three per style. Each has eight occasion editions. The 20 originals are extra choices in their own occasions. Before administrator pauses, weddings, birthdays, graduations and dinners have 57 choices each. Engagements, business events, conferences and other gatherings have 56 each. Blank paper is separate. The public sample collection retains its original 20 entries and order.

- `families.ts` defines permanent family IDs, display names, styles and paper and ink colors. `catalog.ts` indexes keys and groups by occasion and style. A new key combines the occasion and family ID. Never recycle an ID. Pauses apply to individual keys. Existing drafts and published editions still resolve by their stored keys.
- `compositions.ts` checks that every family has a layout. Add a layout in `painted.ts`, `press.ts` or `forms.ts` using the layer helpers in `atelier.ts`. These helpers provide occasion-specific artwork and arrangements for event details. New SVGs need an asset entry in `document.ts` and a drawing in `engraving.tsx`. Keep the original layouts and their legacy HTML rendering available.
- Gallery buttons reserve the paper aspect ratio. One intersection observer per visible list mounts SVGs within 200 pixels of its scroll area and releases distant ones. Browsers without this API render the entire filtered selection. Previews use the same board factory, cover placement and print renderer as the editor. No thumbnail service receives private data.
- Run `pnpm test:unit` for coverage, artwork and layout checks, then `pnpm test:e2e studio-guests.spec.ts` with Chrome and the local stack. The test visits all eight event types, compares the filtered keys and selected layers, checks lazy rendering, and covers editing and publication. Also inspect proofs with short and long names and with and without pictures. Structural checks do not assess artistic quality.

## Format and persistence

Apply `pnpm db:migrate` with the local Casuum stack running. The migration adds the revision column and functions without rewriting saved designs. Generated schema types are in `src/lib/supabase/database.types.ts`. The template registry stays at version 1. New documents have `design.board.version = 2`. A missing board uses the original renderer. The Zod schema in `src/features/invitations/document.ts` is shared by save, draft recovery and guest parsing. Extend by adding a schema and renderer before writing any new version.

The board stores a 600 × 840 coordinate system, ordered layers, paint and opening settings. A layer references a known asset or a typed event field. No user HTML, SVG markup, CSS strings or remote image URLs are interpreted. The renderer uses the bundled Cormorant, Fraunces, Caveat and DM Sans files. Export clones the same SVG, embeds same-origin fonts and pictures, and rasterizes it locally. The public landing page retains its special covers.

The editor retains up to 60 undo steps in memory. Changes use a tab-scoped recovery copy keyed by signed-in user and event, then save after 850 ms of inactivity. Browser storage restrictions or closing the tab can remove unsaved work. Reload the tab after a failed save to recover. Saves run in order. The database compares the expected revision under the event lock. A conflicting editor must reload before applying a recovered version. Publishing writes a separate edition. Existing guest links remain pinned.

## Boundaries

PostgreSQL checks event access, state, template availability, document size, layer and gallery limits and ownership of each stored file. Application validation constrains individual drawing properties. The limits are 80 layers, 96,000 bytes of serialized PostgreSQL JSON, and 900,000 input bytes per single-frame PNG, JPEG or WebP. Sharp verifies and re-encodes the image. Storage paths never appear in guest edition data. The photo route receives the credential in the request body. A service-only lookup resolves the slot against a live guest and the pinned published edition under the existing photo rate limit.

Storage cleanup for unattached uploads is not automated. Editing is online, with recovery in the same tab. No collaborative merge or offline publishing is provided. The editor targets portrait invitations. Physical device, assistive technology and native Somali review remain outstanding.

## Verification

On December 19, 2026, the expanded library rendered six or seven initial thumbnail SVGs per occasion in a 1440 × 940 Chrome viewport. Each collection held 56 or 57 choices. The browser test checks that the first preview unmounts after scrolling to the last design. At 320–1440 pixels the test compared selected proofs against canvas text, layer transforms and colors for all eight saved event types. These are local rendering checks. Physical phone performance remains unmeasured.

Before the library expansion, a December 19 local production build in desktop Chrome took 4.41 seconds from navigation to the first font-ready studio SVG. Five successive template switches took 1.41 seconds including Playwright clicks and waits. These measurements apply only to the original 20 designs.

Run `pnpm test:unit`, `pnpm test:db` and `pnpm test:e2e tests/e2e/studio-guests.spec.ts tests/e2e/events.spec.ts tests/e2e/team-replies.spec.ts tests/e2e/accessibility.spec.ts tests/e2e/landing.spec.ts`. The browser tests require the seeded local stack and Chrome. They exercise real uploads, revision saves, recovery, preview, PNG pixels, publication, guest replies and entry passes. The database tests cover concurrent writers, access isolation, gallery privacy, pinned editions and revocation.
