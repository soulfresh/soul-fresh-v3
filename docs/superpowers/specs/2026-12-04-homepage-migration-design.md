# Homepage Migration Design

## Goal

Replace the legacy jQuery homepage at `src/app/page.tsx` with the homepage
experiment, remove every piece of code, style and dependency the legacy
homepage alone used, and move the building blocks the homepage ships into
`src/components`, so production code never imports from `src/app/experiments`.

Every experiment except the homepage experiment stays and keeps working.

## Background

The new homepage lives in `src/app/experiments/homepage/` as a dev-only page.
It composes the header, projects, project and about prototypes under
`src/app/experiments/(prototypes)/`, plus shared helpers at the top of
`src/app/experiments/` (panel controls, motion maths, hooks). Those folders
mix two kinds of code:

- Building blocks the homepage ships: components, Sass modules, motion maths,
  settings types, and the presets JSON saved from the prototypes' panels.
- Prototype-only code: `page.dev.tsx` files, `*Prototype.tsx` pages, their
  settings panels, preset editors, and the dev-only route handlers that store
  presets.

Some files hold both, for example the header's phase timing functions and the
phase sliders share `PhaseControls.tsx`, and the project settings provider
shares a file with its panel.

The legacy homepage is `src/app/page.tsx`, `init.ts`, `page.scss`,
`HomeBackground.tsx`, `home-background.module.scss` and the jQuery components
in `src/components/`. Of `src/components/`, only `background-gradient`,
`background-drawing` and `dimensions/use-scroll-percent.ts` are used by the
experiments.

## Decisions

- The homepage page is `src/app/page.tsx`, the index. Everything else it
  needs lives in `src/components`.
- `src/components` is organised in feature folders mirroring the prototypes.
- Only what the homepage uses moves. Files are split only where moving them
  whole would drag a dev-only data route or the logo experiment into
  components. Co-located controls (tagline, word-motion and phase sliders)
  move with their maths: they are dev-only in effect, already tree-shaken out
  of production, and splitting them adds churn without a boundary gain.
- The settings panel travels with the homepage. Its `NODE_ENV` gate already
  keeps it out of the production build.
- Raleway goes. Quicksand becomes the only Google Font; the about section's
  bio and "Hello" heading change from Raleway to Quicksand.
- `src/app/data.ts` and `src/app/projects.ts` stay where they are.

## New layout of `src/components`

Each folder lists what moves into it from `src/app/experiments`. Names are
kept unless noted.

- `homepage/`: `HomepageHeader`, `HomepageProjects`, `HomepageDrawing`,
  `HomepageSettings`, `HueStyles`, `ProjectColors`, `RandomChoices`,
  `choices.ts`, `usePageChoice.ts`, `homepage.module.scss`. The
  `body { margin: 0 }` rule from `homepage.scss` moves to a new
  `src/app/globals.scss` that the root layout loads; the prototypes layout's
  `prototypes.scss` loses its duplicate rule.
- `header/`: everything in the header prototype except `HeaderPrototype.tsx`,
  `TextTagline.tsx` and `page.dev.tsx`: `CornerHeader`, `Header`, `HeroLogo`,
  `LogoChoice`, `LogoWord`, `PhaseControls`, `Tagline`, `WordMotion`,
  `calSansLayout.ts`, `headerLayout.ts`, `hues.json`, `hues.ts`,
  `logoMotion.ts`, `pathGlyphs.ts`, `presets.json`, `presets.ts`,
  `readLogo.ts`, `settings.ts`, `stretchWord.ts`, `taglineMotion.ts`,
  `useTimeline.ts`, `header.module.scss`, `logo-choice.module.scss`.
- `projects/`: `ProjectList`, `ProjectYears`, `projects.module.scss`,
  `presets.json`, `presets.ts`.
- `project/`: `Project`, `ProjectTitle`, `ProjectDetails`, `ProjectVideo`,
  `ProjectMotion`, `VideoMotion`, `VideoPlayback`, `DetailsFade`,
  `ScrollSpring`, `presets.ts`, `project.module.scss`, `_layout.scss`, and
  `ProjectSettings.tsx` reduced to `ProjectSettingsProvider`,
  `useProjectSettings`, the settings types (`YearsSettings`,
  `ProjectsSnapshot`, `ProjectsPreset`) and their defaults.
- `about/`: `About`, `AboutTitle`, `EmailCopy`, `YearsSince`,
  `emailLayout.ts`, `about.module.scss`. `about-page.module.scss` stays with
  the about prototype.
- `reveal/`: `RevealVideo`, `revealMotion.ts`, `settings.ts`, `videoSize.ts`,
  `videoSources.ts`, `presets.json`, `reveal.module.scss`, and a new
  `RevealItem.ts` holding the `RevealItem` interface moved out of
  `RevealPrototype.tsx`.
- `motion/`: `stretch.ts`, `morph.ts`, `easings.ts`, `stagger.ts`,
  `MorphingRect.tsx`, `useNearView.ts`, `useCssFlag.ts`.
- `panel/`: `Panel`, `PanelSection`, `panel.module.scss`, `Range`,
  `EasingSelect`, `NoJsToggle`, `MorphControls`, `PointsOverlay`,
  `points-overlay.module.scss`, `FullWindowDrawing`,
  `full-window-drawing.module.scss`.
- Kept as they are: `background-gradient`, `background-drawing`.
  `dimensions` keeps only `use-scroll-percent.ts` (and its index).

`googleFontsUrl` and the `FontVariant` type move out of the logo experiment's
`catalog.ts` into `src/fonts/googleFonts.ts`; the logo experiment imports
them from there.

Stays in `src/app/experiments`: every `page.dev.tsx`, `layout.dev.tsx` and
`prototypes.module.scss`, `HeaderPrototype`, `TextTagline` (only the header
prototype uses it, and it reads the logo experiment's favorites),
`RevealPrototype`,
`StretchPrototype`, `MorphPrototype`, the details and ios-toolbar-clipping
pages, `PresetControls`, `usePresets`, `useJsonFile`, `jsonFile.ts`, the
route handlers, `experiments.module.scss`, and the whole logo experiment
(including `useFavorites`).

### Splits

- `ProjectSettings`: the panel component (`ProjectSettings` with its
  `PresetSelect` and `FavoriteFontSelect`) becomes
  `src/app/experiments/(prototypes)/projects/ProjectSettingsPanel.tsx`,
  exporting `ProjectSettings` under the same name, and imports the provider,
  types and defaults from `@/components/project/ProjectSettings`. The
  defaults (`DEFAULT_TITLE`, `DEFAULT_YEARS`, `YEARS_BLENDS`) are exported
  from the components file for the panel's use. The projects prototype's
  page imports the panel from its new file.
- `RevealItem`: `Project.tsx`, `ProjectVideo.tsx` and `RevealPrototype.tsx`
  import it from `@/components/reveal/RevealItem`.

## The homepage page and root layout

- `src/app/page.tsx` is the homepage experiment's page with imports pointing
  at `@/components/...`, the header's `href` set to `/`, and the comment
  about replacing `page.tsx` removed. `showSettings` and the `NODE_ENV` gate
  stay.
- `src/app/layout.tsx` drops the Font Awesome stylesheet link and Raleway. It
  loads Quicksand as `--font-quicksand` and imports `./globals.scss`.
- Metadata and favicon are unchanged.
- `src/app/experiments/homepage/` is deleted. Its `AUDIT.md` moves to
  `docs/performance-audit.md` unchanged.
- The experiments index (`src/app/experiments/page.dev.tsx`) drops the
  Homepage entry.

## Removals

Files:

- `src/app/init.ts`, `src/app/page.scss`, `src/app/HomeBackground.tsx`,
  `src/app/home-background.module.scss`.
- In `src/components/`: `audio-player`, `color-boxes`, `contact`,
  `experience`, `header`, `logo`, `menu`, `projects`, `video-player`,
  `years`, `browser-detect.js`, `element-creator.js`, `jquery.ts`,
  `selectors.js`, `size-animation.js`, `dimensions/dimensions.js`, and the
  barrel `src/components/index.ts`. The kept folders are already imported by
  path.

Dependencies, removed with `yarn remove` so the lockfile follows: `jquery`,
`lodash`, `eventemitter3`, `@types/jquery`, `@types/lodash`. `d3-ease`,
`server-only` and the rest stay.

Fonts:

- `src/style/_variables.scss` keeps a single
  `$f-body: var(--font-quicksand), "Helvetica", sans-serif;` and loses
  `$f-fat`, `$f-thin` and the commented-out alternatives. Every `$f-fat` and
  `$f-thin` use in the remaining Sass becomes `$f-body`.

Sass:

- After the moves, every variable in `_variables.scss` that no remaining file
  uses is deleted (expected: `$left-colors-width`,
  `$left-colors-years-width`, `$z-menu`, `$z-video-overlay`,
  `$hover-state-opacity`, and any unused spacing, size or timing steps). Each
  is checked by grep before deletion; anything still used stays.
- `_utils.scss` and `_theme.scss` are deleted if nothing remaining uses them.
  Today nothing does.

`public/` is unchanged: `poster-frames` is used by `videoSources.ts`, and the
favicons by the layout.

## Keeping the experiments working

- Every import in `src/app/experiments` of a moved file is rewritten to
  `@/components/...` or `@/fonts/...`. Experiment-only files keep importing
  each other relatively.
- Sass: the kept modules that `@use '../project/layout'` (about, details,
  projects, homepage) switch to the moved file at
  `src/components/project/_layout.scss`, by relative path from their new or
  existing location.
- The dev-only preset routes keep their URLs (`/experiments/header/presets`,
  `/experiments/header/hues`, `/experiments/projects/presets`,
  `/experiments/reveal/presets`, `/experiments/logo/saved`,
  `/experiments/logo/favorites`), so `PresetControls`, `useFavorites` and
  `useSavedCombos` need no change. `jsonFileHandlers(name)` resolves `name`
  relative to `src/` instead of `src/app/experiments/`; each route passes the
  file's new location, for example `components/header/presets.json` or
  `app/experiments/logo/saved.json`. Its doc comment follows.
- `HeaderPrototype`, `RevealPrototype`, `StretchPrototype`, `MorphPrototype`
  and the new `ProjectSettingsPanel` import building blocks from components.
  Their behaviour is unchanged.
- `scripts/` imports only the logo experiment's `savedCombo` type, which
  doesn't move.

## Documentation

- `CLAUDE.md`: the "Experiments and the new homepage" section becomes
  "Experiments and the homepage". It describes the finished layout:
  `src/components` holds what the site ships, organised by feature, plus the
  dev-only `panel` helpers; `src/app/experiments` holds the prototype pages,
  their settings panels, preset editors and route handlers; presets JSON
  lives beside the components that read it, and the dev routes write there.
  The sentence about replacing `init.ts` and the jQuery code goes, and the
  rules keep applying to the homepage and every experiment.
- The auto-memory file for the homepage conversion is updated to say the
  migration is done.
- `README.md` needs no change.

## Verification

Each phase of the implementation ends with `yarn cli lint` passing and
`yarn cli build` succeeding (with the dev server stopped). At the end:

- `dist/` contains no reference to `experiments` and no "Projects preset",
  the homepage panel's label: the `NODE_ENV` gate drops `HomepageSettings`
  from the production build. (The panel's Sass does reach production through
  `NoJsToggle.tsx`, whose `useEnhanced` hook the header uses; that is
  accepted and unchanged by this migration.)
- `dist/` contains no `jquery`, `lodash` or `eventemitter3` chunk, and the
  built HTML has no Font Awesome link and no Raleway font.
- In the dev server, `/` renders the complete resting state with JavaScript
  off (logo, tagline, projects, about), and with it on, the header animates
  and the panel appears; the panel's projects preset select and No JS toggle
  work.
- Every experiment page listed in the index loads without console errors,
  and the header, reveal and projects prototypes still show their panels.
- Saving a header preset from the header prototype writes
  `src/components/header/presets.json`; the file is restored afterwards.
- A screenshot of the about section confirms the Quicksand bio and "Hello"
  heading look right.

Browser checks use the Chrome DevTools tools.

## Implementation phases

One plan on the `feat/new-homepage` branch:

1. Move the building blocks into `src/components` and `src/fonts`, split
   `ProjectSettings` and `RevealItem`, rewrite imports and Sass paths, point
   the dev routes at the new preset locations. Experiments all still work.
2. Make `src/app/page.tsx` the homepage, update the layout, add
   `globals.scss`, delete the homepage experiment, move the audit doc.
3. Delete the legacy files and dependencies.
4. Drop Raleway, collapse the font variables, prune unused Sass.
5. Update CLAUDE.md and memory; run the full verification.

## Out of scope

- Any redesign of the about section beyond the font change.
- Moving `data.ts` and `projects.ts`.
- Splitting the co-located slider controls from their maths files.
- Changes to the fonts CLI or the logo experiment beyond the
  `googleFontsUrl` move.
