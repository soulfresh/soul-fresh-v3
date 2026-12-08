# Animated corner navigation

Replaces the plain "About" text link (see `2026-12-07-about-link-design.md`)
with two words drawn as letter paths that move like the logo.

## Behaviour

- **Resting state, from the server.** "About" in Cal Sans letter paths, as
  tall as the corner logo, fixed in the top-right corner, linking to the
  about section. Without JavaScript this is all that shows, fading in by
  CSS after one second so it doesn't flash before the JavaScript would take
  it off screen.
- **Entrance.** Once enhanced, "About" waits above the top edge and, one
  second after mount, stretches down into place.
- **Swap.** When the about section intersects the window, "About" stretches
  back up off the top and "Work", linking to the projects section, stretches
  in from past the right edge. When the section drops back below the window
  both reverse. Whichever word is away is inert.
- **Motion** is `NAV_MOTION` in `navSettings.ts`: the project titles' rise
  with a 0.35s play length and a 0.1s letter stagger. In development the
  panel's "Nav motion" section overrides it.
- **Reduced motion.** No stretching; the CSS hides the word that's away, so
  the swap is a jump.
- **Colour and blend** follow the logos (`--logo-fill`, `--logo-blend`).

## Design

- `useRisingLine` in `taglineMotion.ts` is split: `useStretchedLine` draws a
  word's stretch frames into an SVG for any timeline, and `useRisingLine`
  keeps its observer and timeline and calls it. `riseSeconds` gives a rise's
  length.
- `layoutNav()` in `calSansLayout.ts` lays out both words on the server as
  title layouts (`NavLayout` in `pathGlyphs.ts`).
- `AboutNav` is a client component taking the header presets and the
  layout. It picks the page's preset as `HomepageHeader` does, keeps a
  timeline per word, watches the about section with an
  `IntersectionObserver`, and renders each word as a link with hidden text
  and an SVG, with `inert` and `data-away` on the one that's away. The nav
  carries `data-enhanced` and `data-at-about`.
- Distances come from the layout and preset, not measurement: the words'
  boxes are `--corner-height` tall, which gives layout units per rem, so the
  travel is the corner margin plus the word's height (down) or width (left).
- `ProjectList` exports `PROJECTS_ID` and sets it on its section.
- `nav` joins the `Feature` list, so `?off=nav` shows the resting state.

## Verification

`yarn cli lint`; then in the dev server: JavaScript off shows "About" only,
fading in; on, "About" enters, swaps to "Work" at the about section and
back; "Work" scrolls to the projects; reduced motion jumps between words.
