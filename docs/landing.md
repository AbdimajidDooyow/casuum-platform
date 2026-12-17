# A letter from the coast

The public homepage follows one invitation from a sunlit waterfront to a gathering after dark. The illustration is an imagined coastal scene. The lighthouse, dhows and paper textures carry through to four postage stamps and a personalized postcard.

## Creative direction

Three concepts shaped the design. A wedding radio would have turned celebrations into record sleeves. A family loom would have woven each guest’s name into a textile. The coastal letter won because breaking the seal gives visitors a natural first step and a way to experience a guest’s side of Casuum.

The typography study drew on [Awwwards](https://www.awwwards.com/websites/typography/) and [Siteinspire’s unusual layouts](https://www.siteinspire.com/websites/category/unusual-layout). [Godly](https://godly.design/) and [Land-book’s illustration collection](https://land-book.com/design/website/illustration) informed the choice to let the scene reach the edges of the screen. The envelope and fan explore physical movement with CSS, informed by [Codrops’ carousel study](https://tympanus.net/codrops/2025/05/07/on-scroll-3d-carousel/), [Unseen Studio](https://unseen.co/) and [Hello Monday](https://www.hellomonday.com/).

The repeated bands of color take a cue from [Benaadir cloth in the Smithsonian collection](https://africa.si.edu/collection/object/nmafa_2013-2-15). The page uses original illustrations. The local Fraunces and Caveat subsets have their licenses in `src/app/fonts`.

## Working on the homepage

- The static root page loads the landing fonts. The language switch, copy, envelope and gallery live in `src/features/landing`. App styles and authentication stay separate.
- The public illustrations are pre-rendered WebP files. The phone and desktop scenes use separate compositions. Browsers select one at a time. The opening scene loads first and the evening scene loads lazily.
- The gallery uses the studio catalog and the same invitation renderer. Only five cards are mounted at a time. The events are examples. The public catalog illustrates designs independently of the availability settings in an organizer’s workspace.
- A link such as `/#design=garden-letter&lang=so` opens a public preview. Only known catalog keys are accepted. Guest names stay in memory, the postcard is drawn locally and its temporary URL is released on dismissal. No invitation token, guest response or QR credential is created.
- Use Tab, Enter, Escape, the gallery arrow keys and touch gestures when reviewing changes. Check both languages with reduced motion and review the small-screen layout before changing the headline or the location of the seal.
