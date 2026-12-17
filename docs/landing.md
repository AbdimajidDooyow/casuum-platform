# Casuum invitations

The public route `/` uses a folded invitation mark, Manrope and a violet accent. The invitations carry the expressive type and the color. The app and its editor keep their existing styling.

## Design references

The product-led storytelling in [Resn’s VanMoof case study](https://assets.awwwards.com/awards/gallery/2020/10/resn-vanmoof.pdf#page=8) and physical transitions in [Codrops’ carousel study](https://tympanus.net/codrops/2025/05/07/on-scroll-3d-carousel/) informed how the invitations move. [Godly](https://godly.design/), [Siteinspire](https://www.siteinspire.com/websites/category/typographic) and [Land-book](https://land-book.com/) were references for typography and pacing.

## Behavior

- The fan renders five items from the studio catalog at a time. Drag, swipe, use the arrow buttons or focus the center design and press the arrow keys. Opening any design shows the studio invitation, including its original artwork. Four have an optional sample cover for comparison. Those cover treatments are exclusive to the homepage.
- CSS perspective and pointer events handle the cards. GSAP ScrollTrigger loads separately when motion is allowed and straightens the fan as the visitor reaches the controls. There is no continuous animation loop or WebGL requirement. Standard scrolling, keyboard controls and previews work without the animation chunk.
- The guest walkthrough and the dialog use local examples. They never read private events, issue credentials or submit responses. A sample acceptance can produce a local JPEG souvenir. Sharing opens WhatsApp with the public design key and language in a URL fragment. Guest names and responses stay in the browser.
- The page links to the existing localized registration and events routes. The navigation switches between English and Somali. Landing copy lives in `src/features/landing/text.ts`.

## Review

Run `pnpm test:e2e tests/e2e/landing.spec.ts` with Chrome installed. Check normal and reduced motion, long names, swipe and keyboard behavior, opening and dismissing shared designs, and the narrow Somali layout. Verify that changes to the shared invitation renderer also work with the homepage covers.
