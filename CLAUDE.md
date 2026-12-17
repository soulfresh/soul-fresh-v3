# Soul Fresh website

Next.js 15 (App Router, static export) · React 19 · strict TypeScript · Sass
modules · Yarn 4 · Node 22 (`.nvmrc`). Deployed to Firebase Hosting by GitHub
Actions on merge to `main`.

## Commands

Every task runs through the project CLI; `package.json` has only the `cli`
script, and `./sf <command>` is a shortcut for `yarn cli <command>`. See the
README's CLI section for details.

- `yarn cli start` — dev server on :3000
- `yarn cli build` — static build into `dist/`
- `yarn cli serve` — serve `dist/`
- `yarn cli lint` — `tsc` then ESLint. There is no test framework; this is
  the check to run after changes.
- `yarn cli typecheck` — `tsc` only
- `yarn cli release` — manual Firebase deploy
- `yarn cli fonts` — fetch Google Fonts and build glyph JSON
- `yarn cli posters` — resize `assets/poster-frames/*.png` into
  `public/poster-frames/*.jpg` (missing ones only; `start` and `build` run it)
- `yarn cli video` — encode `.mov` captures into the site's `.mp4`/`.webm`

The CLI lives in `scripts/` (Commander, run with `tsx`): `cli.ts` wires up
the commands in `scripts/commands/`.

## Gotchas

- **Avoid running `yarn cli build` while the dev server is running.** The
  dev server works in `dist/dev`, and the static export clears all of `dist/`
  (`distDir` in `next.config.ts`) first, which can take the dev server down.
- `*.dev.tsx` pages and `*.dev.ts` route handlers (e.g. `saved/route.dev.ts`)
  exist only in development (`pageExtensions`). Under `output: "export"` a
  route handler needs `export const dynamic = "force-static"` even in dev.
  Experiments live under `src/app/experiments/`.
- Purely decorative, random output (the background drawings) renders `null`
  until mounted, to avoid hydration mismatches. Page content must not; see
  "Experiments and the homepage".
- **After editing `src/style/_variables.scss`, stop the dev server and delete
  `dist/dev`.** Sass modules reach it through a load path (`sassOptions` in
  `next.config.ts`), which Turbopack's persistent dev cache doesn't track, so
  a module compiled earlier keeps using the old variables, even across
  restarts: a new variable fails as "Undefined variable".
- `src/app/globals.scss` removes the body margin for every page; prototypes
  rely on it too.

## Fonts and glyphs

`fonts.config.ts` lists the fonts. `yarn cli fonts` downloads them into
`assets/fonts/` and builds `src/fonts/generated/*.json` (outlines in font units,
y down, baseline at 0, cubic curves only). Adding a font also needs an export
line in `src/fonts/index.ts`. `layoutText` in `src/fonts/layout.ts` positions
glyphs on a line. Fonts, licences and generated JSON are committed; use
`--force` to rebuild after changing a font's config. A full `yarn cli fonts` run
also builds `src/app/experiments/logo/generated/catalog.json` (Google Fonts
families + Feeling and appearance tags) for the logo experiment. It also builds
every font used by the logo experiment's `saved.json` (these need no export in
`src/fonts/index.ts`), then always rebuilds `src/logos/generated/logos.json`
(glyph shapes and positions for each saved logo).

## Experiments and the homepage

The homepage is `src/app/page.tsx`, composed from `src/components`: feature
folders (`header`, `projects`, `project`, `about`, `reveal`, `homepage`),
the shared motion maths (`motion`), the background drawing and gradient,
and the dev-only settings panel pieces (`panel`). Production code never
imports from `src/app/experiments`, which holds the prototype pages
(`*Prototype.tsx`, `page.dev.tsx`), their settings panels and preset
editors, and the dev-only route handlers. Every experiment, and the
homepage, must follow these rules:

- **The server renders the resting state.** Content (logo, tagline,
  projects) is complete and laid out with JavaScript disabled. JS animates
  into or out of that state after mount; it never supplies content that is
  otherwise missing.
- **Layout comes from CSS, not JS measurement.** Use viewport, container,
  `rem` or SVG viewBox units and `aspect-ratio`. Don't read
  `window.innerWidth`/`innerHeight` for layout. Where motion maths needs a
  size, read it with `ResizeObserver` from the element CSS has laid out.
- **One long, responsive scroll.** Breakpoints live in the component's Sass
  module. The settings panel's breakpoint is `$panel-breakpoint` in
  `src/style/_variables.scss`.
- **Motion is an enhancement** and respects `prefers-reduced-motion` by
  jumping to the resting state.
- **The settings panel is dev-only.** Tunables render into the shared
  `Panel` (`src/components/panel/Panel.tsx`, with `PanelSection` for groups
  and `panel.module.scss`'s `field`/`checkbox` classes for controls). It is
  hidden below `$panel-breakpoint`. The homepage renders `HomepageSettings`
  behind a `NODE_ENV` check (a dynamic import), so the production build
  drops it.
- **Presets are for settings chosen at runtime.** The header and reveal
  prototypes have them (`usePresets`/`PresetControls` in
  `src/app/experiments/`, stored through a dev-only route into the
  `presets.json` beside the components that read it, e.g.
  `src/components/header/presets.json`); the server page reads that JSON directly,
  and the reveal's responsive counterpart, the projects prototype, reads
  the reveal's. The header's presets (entrance, corner and tagline)
  store lengths as rem numbers, which the page outputs as custom
  properties; its starting hues are presets of their own (`hues.json`).
  The homepage picks a logo, a header preset and a hue at random on each
  load, before paint. The projects prototype has presets too, through the
  `presets` prop of `ProjectSettings`; they keep their titles' own rise,
  and refer to reveal presets by name, so they follow changes to them.
  Other experiments keep settled values as an exported constant.

## Working here

Don't commit or push unless asked.
