# Experiment Panel and Homepage Principles Design

## Goal

Prepare the experiments for becoming the new homepage. This is the first of
three pieces:

1. **This spec.** Write down the principles the new homepage follows, and
   give every experiment one shared settings panel so there is a single
   implementation to carry onto the homepage.
2. Refactor the intro experiment to the principles (its own spec).
3. Refactor the reveal experiment to the principles (its own spec).

The homepage conversion itself (composing intro, reveal and the projects
into `src/app/page.tsx`, removing jQuery and `legacy/`) comes after those.

## Background

- The homepage (`src/app/page.tsx`) is server rendered, but all its
  interactivity runs through jQuery from `src/app/init.ts` and
  `src/components/*-interactivity.js`. It will be replaced by the intro and
  reveal experiments composed into one long scrolling page.
- Each experiment has its own fixed settings panel in the top right:
  - `logo/ControlsPanel.tsx` with `logo.module.scss` (`.controls`,
    `.collapsed`, `.toggle`). 30rem wide, solid white. A header button
    collapses it, and it collapses by itself while the saved grid scrolls up
    into the space it would occupy (`avoid`).
  - `MorphControls.tsx` with `morph-controls.module.scss`. The shell (a
    `<form className={styles.controls}>`) is welded to the morph settings
    controls. Reveal and morph use it; reveal adds `hideWhenNarrow`.
  - Intro's `<form className={styles.controls}>` in `IntroPrototype.tsx`,
    styled in `intro.module.scss` with its own copy of the shell, its own
    small-screen hide, and `.phase`/`.phaseBody` collapsible sections.
  - Stretch's `<form className={styles.controls}>` in
    `StretchPrototype.tsx`, with its own copy of the shell and no
    small-screen hide.
- Only intro has presets. `useIntroPresets.ts` wraps the generic
  `useJsonFile` with intro's types, and `PresetControls.tsx` is typed to
  `IntroSettings`. Presets are saved through the dev-only route
  `intro/presets/route.dev.ts` into `intro/presets.json`.
- The `(prototypes)/layout.dev.tsx` gives the prototype pages a back link
  and a body reset. The logo experiment is outside that group.

## Principles

These go into `CLAUDE.md` under a new section, "Experiments and the new
homepage". They apply to the intro and reveal refactors, to the one further
experiment planned, and to the homepage.

1. **The server renders the resting state.** Every piece of page content
   must be complete and correctly laid out with JavaScript disabled. JS
   animates into or out of that state after mount; it never supplies
   content that is otherwise missing. Rendering `null` until mounted is
   reserved for purely decorative, random output (the background
   drawings), never for content such as the logo, tagline or projects.
2. **Layout comes from CSS, not JS measurement.** Sizes are expressed in
   viewport, container, `rem` or SVG viewBox units, with `aspect-ratio`
   where a shape must hold. `window.innerWidth`/`innerHeight` is not used
   for layout. Where the motion maths genuinely needs a size (the intro's
   corner transform), it is read with `ResizeObserver` from the element
   CSS has already laid out.
3. **The page is one long scroll and must be responsive.** Breakpoints live
   in the component's Sass module. The settings panel's breakpoint is the
   single shared one in `src/style/_variables.scss`.
4. **Motion is an enhancement.** Animations respect
   `prefers-reduced-motion` by jumping to the resting state.
5. **The settings panel is dev-only.** Every experiment, and later the
   homepage in development, renders its tunables into the shared `Panel`.
   The panel is hidden below the shared breakpoint so prototypes can be
   tried at small sizes.
6. **Presets are for settings that will be chosen at runtime.** Only the
   intro has them. Other experiments keep their settled values as a plain
   exported constant once they are tuned.

The existing Gotcha "Components using randomness or browser APIs render
`null` until mounted" is narrowed to match principle 1.

## Shared panel

### `src/app/experiments/Panel.tsx` and `panel.module.scss`

One fixed panel in the top right, replacing all four shells.

```ts
interface PanelProps {
  /** Header text. Default "Controls". */
  title?: string;
  /** 30rem instead of the default 16rem; for the logo picker. */
  wide?: boolean;
  /** Hides the panel while this element scrolls up into the space the
   * expanded panel occupies, and shows it again when it leaves. */
  avoid?: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}
```

- Renders a `<form onSubmit={preventDefault}>` so Enter in a field never
  submits. Inside, a header `<button aria-expanded>` with the title and a
  ▾/▸ marker toggles `collapsed`; children stay mounted and are hidden with CSS while
  collapsed, so their state survives.
  This is the logo panel's behaviour, now on every panel.
- The `avoid` overlap detection moves from `logo/ControlsPanel.tsx`
  (scroll listener and `ResizeObserver` on body, comparing the element's
  top with the bottom of the expanded panel), but its outcome changes:
  while overlapping, the panel is hidden (`display: none` via a `.hidden`
  class) instead of collapsed. Hiding does not touch the `collapsed` state,
  so the panel returns in whatever state the user left it. Since the
  hidden panel has no height, the expanded height is measured only while
  the panel is shown and expanded, and the last measurement is kept, as
  now. Without `avoid` the effect is not installed.
- Styles, taken from the intro shell since it is the most complete:
  `position: fixed; top/right: 1rem; z-index: 1; width: 16rem` (`.wide`
  is 30rem); `max-height: calc(100vh - 2rem); overflow-y: auto`;
  translucent white background; `pointer-events: auto`; the `label`,
  `span` and `.checkbox` rules. `.collapsed` shrinks to the header. Hidden
  with `display: none` below `$panel-breakpoint` (1300px, new in
  `_variables.scss`), unconditionally. The logo panel's solid white and
  shadow are dropped in favour of the shared look.

### `src/app/experiments/PanelSection.tsx`

A collapsible section inside a panel, extracted from intro's
`PhaseControls` (`<details>` with a bold `<summary>` and a column body).
Props: `title`, `defaultOpen?`, `children`. Styles (`.section`,
`.sectionBody`) move from `intro.module.scss` into `panel.module.scss`.

### Migration of each experiment

Behaviour is unchanged except where stated.

- **Logo** (`Wordmark.tsx`): `<Panel wide avoid={savedRef}>` replaces
  `ControlsPanel`. Delete `ControlsPanel.tsx` and the `.controls`,
  `.collapsed`, `.toggle` rules in `logo.module.scss`. New: the panel is
  hidden below the breakpoint like the others, and it disappears rather
  than collapses while the saved grid scrolls under it.
- **Morph controls** (`MorphControls.tsx`): drops its shell and `className`
  prop and returns a fragment of controls. Callers wrap it in `<Panel>`.
  `morph-controls.module.scss` is deleted; its `.checkbox` is served by the
  panel's. Any morph-only styling moves to `morph/morph.module.scss`.
- **Reveal** (`RevealPrototype.tsx`): `<Panel><MorphControls …/>…</Panel>`
  replaces the `className={controlStyles.hideWhenNarrow}` usage.
- **Morph** (`MorphPrototype.tsx`): same wrap. New: hidden below the
  breakpoint.
- **Stretch** (`StretchPrototype.tsx`): `<Panel>` replaces the `.controls`
  form. Shell rules removed from its module. New: hidden below the
  breakpoint, and collapsible.
- **Intro** (`IntroPrototype.tsx`, `PhaseControls.tsx`): `<Panel>` replaces
  the form; `PhaseControls` uses `PanelSection`. `.controls`, `.phase`,
  `.phaseBody` removed from `intro.module.scss`; `.word` and `.error` stay.

## Presets

Make the plumbing generic so the intro's types are not baked into shared
code, with intro as the only consumer.

- `src/app/experiments/usePresets.ts`: `usePresets<T extends { name:
  string }>(endpoint, onLoaded?)`, which is `useIntroPresets` with the
  type and endpoint parameterised. Returns `{ presets, loaded, error,
  save, retry }`; `save` replaces by name or appends, as now.
- `src/app/experiments/PresetControls.tsx`: `PresetControls<T>` with props
  `endpoint`, `settings: T`, `onLoad: (settings: T) => void`. Same UI
  (select, Save as…, error line). The `.error` style moves to
  `panel.module.scss`.
- `intro/useIntroPresets.ts` becomes `intro/settings.ts`, holding only
  `IntroSettings` and `IntroPreset`. `IntroPrototype` renders
  `<PresetControls endpoint="/experiments/intro/presets" …/>`.

## Out of scope

- No-JS and responsive changes to intro and reveal (pieces two and three).
- Reveal's settled-defaults constant (piece three, once the values are
  chosen).
- Rendering the panel on the homepage in development, and the logo and
  background reroll controls there (the homepage conversion).
- Removing jQuery, `src/components/*-interactivity.js` or `legacy/`.

## Verification

There is no test framework. The check is `yarn cli lint` (tsc then
ESLint), then by hand in the dev server:

- Each of logo, intro, reveal, stretch and morph shows one panel in the top
  right that collapses from its header and disappears below 1300px.
- On the logo page the panel disappears as the saved grid scrolls under
  it and returns, in its previous collapsed or expanded state, when the
  grid scrolls away.
- On the intro page the first preset loads on mount, and Save as… writes
  to `presets.json`.
- `grep` finds no remaining `position: fixed` panel shells outside
  `panel.module.scss` and no `hideWhenNarrow`.
