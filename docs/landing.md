# Casuum invitations

The studio preview now renders the editable board from the creative studio. The four homepage covers remain separate. The other fan cards use the same compositions as the studio. See the [studio guide](creative-studio.md) for the document format and publication rules.

The public route `/` uses a folded invitation mark, Manrope and a violet accent. The invitations carry the expressive type and the color. The app and its editor keep their existing styling.

## Design references

The product-led storytelling in [Resn’s VanMoof case study](https://assets.awwwards.com/awards/gallery/2020/10/resn-vanmoof.pdf#page=8) and physical transitions in [Codrops’ carousel study](https://tympanus.net/codrops/2025/05/07/on-scroll-3d-carousel/) informed how the invitations move. [Godly](https://godly.design/), [Siteinspire](https://www.siteinspire.com/websites/category/typographic) and [Land-book](https://land-book.com/) were references for typography and pacing.

## Behavior

- The hero headline uses a one-time CSS word reveal that starts at first paint, followed by a handwritten underline. The initial heading space stays reserved. Reduced-motion and no-script visitors see the finished heading immediately.

- The fan renders five items from the studio catalog at a time. Drag, swipe, use the arrow buttons or focus the center design and press the arrow keys. Opening any design shows the studio invitation, including its original artwork. Four have an optional sample cover for comparison. Those cover treatments are exclusive to the homepage.
- CSS perspective and pointer events handle the cards. GSAP ScrollTrigger loads separately when motion is allowed and straightens the fan as the visitor reaches the controls. There is no continuous animation loop or WebGL requirement. Standard scrolling, keyboard controls and previews work without the animation chunk.
- The "How it works" section presents three steps as a perforated ticket. All steps stay visible, with templates, a personal link and reply, and a sample entry pass illustrating the workflow. The layout stacks on smaller screens. Name entry is confined to the optional invitation preview.
- The guest examples and the dialog use local data. They never read private events, issue credentials or submit responses. A sample acceptance can produce a local JPEG souvenir. Visitors can copy a public design link, select it manually if clipboard access fails, or send it through WhatsApp. Only the public design key and language go in the URL fragment. Guest names and responses stay in the browser.
- The two sections at `#replies` and `#guest-list` share a sample reply locally. Choosing a response resets the list filter so the updated guest stays visible. Visitors can filter replies by status. Reloading the page clears the example.
- The footer envelope holds a decorative invitation. GSAP moves the card into view once as visitors reach the footer. Reduced-motion visitors see the artwork in its resting position.
- The page links to the existing localized registration and events routes. The navigation switches between English and Somali. Landing copy lives in `src/features/landing/text.ts`.

## Review

Run `pnpm test:e2e tests/e2e/landing.spec.ts` with Chrome installed. Check normal and reduced motion, long names, swipe and keyboard behavior, opening and dismissing shared designs, and the narrow Somali layout. Verify that changes to the shared invitation renderer also work with the homepage covers.
