# Logo Shapes Pipeline Design

## Goal

Turn the logos saved in the logo experiment (`src/app/experiments/logo/saved.json`)
into committed glyph outline data that the homepage can pick from at random
and animate with the stretch animation, moving "Soul" and "Fresh" in from
different directions.

The homepage rewrite that consumes this data is a separate design. This spec
covers only producing the data and a small module for reading it.

## Background

- The stretch animation (`src/app/experiments/stretch/stretch.ts`) animates
  point data (`Shape`, the `M`/`L`/`C`/`Z` segment arrays from the font
  JSON) and serialises to a `<path d>` each frame. It does not animate SVG
  files, so the pipeline produces shapes, not SVGs.
- The font pipeline (`yarn cli fonts`) already subsets by character, keys
  glyphs by character, and `layoutText` (`src/fonts/layout.ts`) applies
  pair kerning, returning one shape per glyph.
- A saved logo (`SavedCombo` in `useSavedCombos.ts`) is one font family per
  word plus `soulSize`, `freshSize`, `gap`, `offset` in CSS pixels. It has
  no weight or italic; the experiment shows Google Fonts' default instance.
- `saved.json` holds 33 combos using 35 distinct families. Only Archivo
  Black has been through the font pipeline.

## Decisions

- **`logos.json` is built by `yarn cli fonts`**, as a step after the fonts
  are built, so the glyph data it depends on is always present.
- **Logo families are discovered from `saved.json`**, not listed by hand in
  `fonts.config.ts`. Each gets a normal, full-ASCII glyph JSON in
  `src/fonts/generated/`, consistent with configured fonts.
- **Weight and italic become explicit** on `SavedCombo` (optional fields
  with defaults). No experiment UI for them yet; `saved.json` is edited by
  hand to change one.
- **Glyphs are stored once per font** in `logos.json`, with each logo
  referring to them by font key and character. Only the characters the
  logos use are included, so production never loads the full font JSON.
- **Per-glyph positions are preserved**, so the app can animate letters
  individually or as words.
- **Coordinates are CSS pixels as saved**, origin at the start of "Soul"'s
  pen on the shared baseline. The output matches the experiment 1:1, and
  the homepage does its own centring and scaling.
- **`logos.json` lives in a new `src/logos/` module**, separate from the
  experiment and the general font module.
- **Logo-only fonts are not exported from `src/fonts/index.ts`.** Nothing
  imports them by name; their shapes travel in `logos.json`.

## Saved combo changes

`SavedCombo` (`src/app/experiments/logo/useSavedCombos.ts`) gains:

```ts
soulWeight?: number;    // default 400
freshWeight?: number;   // default 400
soulItalic?: boolean;   // default false
freshItalic?: boolean;  // default false
```

`withDefaults()` fills them. `sameCombo()` compares them.

So a hand-edited weight shows correctly in the experiment:

- `Wordmark.tsx` and `SavedCombos.tsx` set `fontWeight` and `fontStyle`
  on each word's span from the combo.
- `googleFontsUrl()` (`catalog.ts`) accepts the set of
  `(family, weight, italic)` the page needs and requests those axes
  (`family=Name:ital,wght@0,400;1,700`), so the browser never synthesises
  a bold or italic. Callers that only know a family (the picker) keep
  requesting the default instance as today.

`saved.json` is not modified; defaults apply.

## Fonts command changes

### Font discovery

`selectFonts()` in `scripts/commands/fonts.ts` builds its list from the
union of:

1. `fonts.config.ts` entries, as today.
2. One `FontConfig` per distinct `(family, weight, italic)` across every
   combo in `saved.json` (after `withDefaults()`), with the default
   printable-ASCII character set.

Deduplicated on family + weight + italic; a configured font wins over a
derived one so its `characters` setting is respected. `yarn cli fonts
<family>` still filters to the named families, from the combined list.
`--force` and `--refetch` behave as today.

Reading `saved.json` from the CLI goes through a small helper in
`scripts/fonts/saved.ts` that imports the `SavedCombo` type and
`withDefaults` from the experiment, so the CLI and the app agree on the
defaults.

### Weight verification

Google's css2 API may answer with a different instance than requested if a
family lacks that weight or style. After fetching, `buildFont` compares the
font's `OS/2` weight class and italic flag against the config and throws
with a clear message if they differ. The build fails rather than silently
producing a logo in the wrong weight.

### Building `logos.json`

Runs on a full `yarn cli fonts` (no family arguments), after fonts and
alongside the catalog step. Always rebuilt; it is cheap and deterministic.

For each combo in `saved.json`:

1. `withDefaults(combo)`.
2. Load the glyph JSON for each word's font from `src/fonts/generated/`.
3. `layoutText(soulFont, "Soul", { size: soulSize })` and
   `layoutText(freshFont, "Fresh", { size: freshSize })`.
4. Place "Fresh" at `x = soul.width + gap`, `y = offset`.
5. Compute the logo's bounding box from the placed, scaled glyph bounds.

`layoutText` returns already-scaled shapes, but `logos.json` stores the
per-glyph pen position and leaves scaling to the client. The build uses
the `x` of each `LaidOutGlyph` (and the word's `width`) and ignores the
returned shape, taking glyph outlines from the font data instead. The
bounding box is computed from the font's per-glyph `bounds` scaled by
`size / unitsPerEm` and offset by the glyph position.

Output: `src/logos/generated/logos.json`, formatted like the other
generated files (`writeFileAtomic`, stable key order).

```ts
interface LogosData {
  fonts: Record<FontKey, LogoFont>;
  logos: Logo[];
}

/** e.g. "archivoblack-400", "playfairdisplay-700-italic". */
type FontKey = string;

interface LogoFont {
  family: string;
  weight: number;
  italic: boolean;
  unitsPerEm: number;
  capHeight: number;
  /** Outlines in font units, y down, baseline at 0. Only characters that
   *  some logo uses from this font. */
  glyphs: Record<string, Shape>;
}

interface Logo {
  /** The SavedCombo id. */
  id: string;
  /** Whole logo, CSS px, origin at the start of "Soul" on the baseline. */
  bounds: { x1: number; y1: number; x2: number; y2: number };
  words: { soul: LogoWord; fresh: LogoWord };
}

interface LogoWord {
  fontKey: FontKey;
  /** Font size in CSS px. Shapes are scaled by size / unitsPerEm. */
  size: number;
  /** Pen position of each glyph in CSS px (baseline at y). */
  glyphs: { char: string; x: number; y: number }[];
}
```

`Shape` is the existing type from `src/fonts/types.ts`.

A character a font lacks (listed in the font's `missing`) causes the build
to fail with the family and character named, since the logo cannot be
drawn as saved.

## `src/logos/` module

```
src/logos/
  generated/logos.json   # committed output of yarn cli fonts
  types.ts               # LogosData and friends, above
  index.ts               # typed export of the JSON + placeLogo
```

`placeLogo(logo: Logo, data: LogosData): PlacedLogo` resolves one logo into
drawable shapes:

```ts
interface PlacedLogo {
  bounds: Logo["bounds"];
  soul: PlacedGlyph[];
  fresh: PlacedGlyph[];
}
interface PlacedGlyph {
  char: string;
  /** Scaled and translated into logo coordinates (CSS px). */
  shape: Shape;
}
```

It scales each glyph by `size / unitsPerEm` and translates it to its pen
position. The scale-and-translate helper comes from `src/fonts/layout.ts`
(`place()` exported, or a shared helper added beside it) so layout and
`placeLogo` cannot drift apart.

Letters stay separate, so a caller can animate `soul` and `fresh` as two
groups or each glyph on its own.

## Verification

There is no test framework. The checks are:

1. `yarn cli fonts` completes; fetches 34 new families, builds their glyph
   JSON, writes `logos.json`. A second run reports everything skipped and
   produces no diff in `logos.json`.
2. `yarn cli lint` passes.
3. A dev-only page `src/app/experiments/logo/compare/page.dev.tsx` renders
   each saved combo twice, superimposed: as HTML text (the experiment's
   `Wordmark`) and as `placeLogo()` paths in an `<svg>`, with the SVG in a
   contrasting colour. This shows the drift between browser inline layout
   and `layoutText` widths. Up to a couple of pixels on "Fresh"'s x is
   expected and acceptable; anything larger means a layout bug.

## Out of scope

- The homepage rewrite and the stretch entrance animation.
- Weight/italic controls in the logo experiment UI.
- Exporting standalone SVG files. If wanted later, it is a short addition
  to the `logos.json` step using `toPathData`.
- Ligatures and other OpenType features (unchanged from the font pipeline).

## Risks

- A family might be served as a variable font whose `OS/2` weight class
  does not match the requested instance. The weight check will reject it
  and the remedy (pinning a named instance, or relaxing the check for that
  family) is decided when it happens.
- Fetching 34 families is one-off network work in the pipeline; the site
  build stays offline.
