# Logo Shapes Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `yarn cli fonts` builds `src/logos/generated/logos.json` — glyph outlines and per-glyph positions for every logo saved in the logo experiment — and a `src/logos/` module resolves one logo into drawable shapes.

**Architecture:** Saved combos gain explicit weight/italic. The fonts command derives extra `FontConfig`s from `saved.json`, fetches and builds them like configured fonts, then lays out each combo with the existing `layoutText` and writes `logos.json` with glyphs stored once per font. `src/logos/placeLogo` scales and translates glyph refs into CSS-px shapes, one shape per letter.

**Tech Stack:** Node 22, TypeScript (strict), tsx, Commander, fontkit, Next 16 (static export), React 19.

Spec: `docs/superpowers/specs/2026-11-28-logo-shapes-pipeline-design.md`.

## Global Constraints

- No test framework exists. Verification is `yarn cli typecheck`, `yarn cli lint`, running `yarn cli fonts`, and dev pages. Run `yarn cli lint` before every commit.
- Do not run `yarn cli build` while a dev server is running (it clears `dist/`).
- Match the surrounding code's comment style: short `/** */` doc comments on exports, plain `//` for the why.
- Coordinates in `logos.json` are CSS pixels, origin at the start of "Soul" on the shared baseline, y down.
- Weight defaults to `400`, italic to `false`, everywhere.
- Commit after each task. Do **not** push.
- Commit messages end with:
  ```
  Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01AKm7rqRaHPkZLQZKK9bxD7
  ```

## File structure

```
src/app/experiments/logo/
  savedCombo.ts            # NEW: SavedCombo type, defaults, withDefaults, sameCombo (no React)
  useSavedCombos.ts        # re-exports from savedCombo.ts; hook only
  catalog.ts               # googleFontsUrl accepts weight/italic variants
  Wordmark.tsx             # fontWeight/fontStyle on spans; passes variants to googleFontsUrl
  SavedCombos.tsx          # fontWeight/fontStyle on spans
  compare/page.dev.tsx     # NEW: HTML vs outline comparison page
scripts/fonts/
  files.ts                 # fontKey() exported
  build.ts                 # weight/italic verification; formatShapes()
  saved.ts                 # NEW: read saved.json → SavedCombo[] and FontConfig[]
  logos.ts                 # NEW: buildLogos(), formatLogos()
scripts/commands/fonts.ts  # union of configured + saved fonts; logos step
src/fonts/layout.ts        # placeShape() exported
src/logos/
  types.ts                 # NEW: LogosData, LogoFont, Logo, LogoWord
  generated/logos.json     # NEW: built output
  index.ts                 # NEW: typed data export + placeLogo()
README.md, CLAUDE.md       # docs
```

---

### Task 1: Saved combo weight and italic

**Files:**
- Create: `src/app/experiments/logo/savedCombo.ts`
- Modify: `src/app/experiments/logo/useSavedCombos.ts`
- Modify: `src/app/experiments/logo/SavedCombos.tsx`
- Modify: `src/app/experiments/logo/Wordmark.tsx:98-112`
- Commit first: `src/app/experiments/logo/saved.json` (pending working-tree edit)

**Interfaces:**
- Produces: `SavedCombo` with optional `soulWeight`, `freshWeight` (number), `soulItalic`, `freshItalic` (boolean); `withDefaults(combo): Required<SavedCombo>`; `DEFAULT_WEIGHT = 400`. All exported from `savedCombo.ts` and re-exported by `useSavedCombos.ts`.

- [ ] **Step 1: Commit the pending saved.json edit on its own**

```bash
git add src/app/experiments/logo/saved.json
git commit -m "chore: update saved logo combos"
```

- [ ] **Step 2: Create `savedCombo.ts`** with everything from `useSavedCombos.ts` that is not the hook, plus the new fields. No `"use client"` — the CLI imports this file.

```ts
/** Stage font size in pixels when nothing else is chosen (8rem). */
export const DEFAULT_SIZE = 128;
/**
 * Gap for combos saved before the gap existed: the stage then used a fixed
 * 0.35em, about 40px at the default size.
 */
export const LEGACY_GAP = 40;
/** Google Fonts' default instance, which the stage shows when no weight is set. */
export const DEFAULT_WEIGHT = 400;

export interface SavedCombo {
  id: string;
  /** Family name for "Soul". */
  soul: string;
  /** Family name for "Fresh". */
  fresh: string;
  // Sizes and gap are in pixels. Combos saved before these existed lack
  // them; `withDefaults` fills them in.
  soulSize?: number;
  freshSize?: number;
  gap?: number;
  /** How far "Fresh" sits below its baseline position (negative is up). */
  offset?: number;
  // Weight and style have no UI yet; edit saved.json to change them.
  soulWeight?: number;
  freshWeight?: number;
  soulItalic?: boolean;
  freshItalic?: boolean;
}

/** A combo with every optional field filled in. */
export function withDefaults(combo: SavedCombo): Required<SavedCombo> {
  return {
    ...combo,
    soulSize: combo.soulSize ?? DEFAULT_SIZE,
    freshSize: combo.freshSize ?? DEFAULT_SIZE,
    gap: combo.gap ?? LEGACY_GAP,
    offset: combo.offset ?? 0,
    soulWeight: combo.soulWeight ?? DEFAULT_WEIGHT,
    freshWeight: combo.freshWeight ?? DEFAULT_WEIGHT,
    soulItalic: combo.soulItalic ?? false,
    freshItalic: combo.freshItalic ?? false,
  };
}

/** True when two combos would render identically. */
export function sameCombo(a: SavedCombo, b: SavedCombo) {
  const x = withDefaults(a);
  const y = withDefaults(b);
  return (
    x.soul === y.soul &&
    x.fresh === y.fresh &&
    x.soulSize === y.soulSize &&
    x.freshSize === y.freshSize &&
    x.gap === y.gap &&
    x.offset === y.offset &&
    x.soulWeight === y.soulWeight &&
    x.freshWeight === y.freshWeight &&
    x.soulItalic === y.soulItalic &&
    x.freshItalic === y.freshItalic
  );
}
```

- [ ] **Step 3: Slim `useSavedCombos.ts`** to the hook. Delete the constants, interface, `withDefaults` and `sameCombo` from it; import `sameCombo` and `SavedCombo` from `./savedCombo`; add a re-export so existing imports keep working:

```ts
export {
  DEFAULT_SIZE,
  DEFAULT_WEIGHT,
  LEGACY_GAP,
  type SavedCombo,
  withDefaults,
} from "./savedCombo";
```

- [ ] **Step 4: Render weight and style in `SavedCombos.tsx`.** On the "Soul" span add `fontWeight: combo.soulWeight, fontStyle: combo.soulItalic ? "italic" : "normal"`; on the "Fresh" span `fontWeight: combo.freshWeight, fontStyle: combo.freshItalic ? "italic" : "normal"`. Append weight to the card label only when it is not the default, e.g. `{combo.soul}{combo.soulWeight !== DEFAULT_WEIGHT ? ` ${combo.soulWeight}` : ""}{combo.soulItalic ? " italic" : ""} {combo.soulSize}px`.

- [ ] **Step 5: Wordmark saves explicit defaults.** In `save()` add `soulWeight: DEFAULT_WEIGHT, freshWeight: DEFAULT_WEIGHT, soulItalic: false, freshItalic: false` so new saves are self-describing. (The stage itself has no weight picker; it keeps rendering the default instance. `load()` is unchanged.)

- [ ] **Step 6: Typecheck and lint**

Run: `yarn cli lint`
Expected: passes with no errors.

- [ ] **Step 7: Commit**

```bash
git add src/app/experiments/logo/savedCombo.ts src/app/experiments/logo/useSavedCombos.ts src/app/experiments/logo/SavedCombos.tsx src/app/experiments/logo/Wordmark.tsx
git commit -m "feat(logo): record weight and italic on saved combos"
```

---

### Task 2: Google Fonts URL with weight and italic axes

**Files:**
- Modify: `src/app/experiments/logo/catalog.ts:58-67`
- Modify: `src/app/experiments/logo/Wordmark.tsx:56-61,88-92`

**Interfaces:**
- Consumes: `withDefaults`, `DEFAULT_WEIGHT` from Task 1.
- Produces: `interface FontVariant { family: string; weight?: number; italic?: boolean }` and `googleFontsUrl(fonts: Iterable<string | FontVariant>): string`, exported from `catalog.ts`.

- [ ] **Step 1: Replace `googleFontsUrl`** in `catalog.ts`:

```ts
/** A family at one weight and style. Missing fields mean Google's default. */
export interface FontVariant {
  family: string;
  weight?: number;
  italic?: boolean;
}

/**
 * Google Fonts stylesheet URL for each family and variant. A family wanted
 * only at the default (400 regular) is requested without axes, as the
 * picker does for the whole catalog; any other weight or italic adds an
 * `ital,wght` axis list so the browser never synthesises bold or italic.
 */
export function googleFontsUrl(fonts: Iterable<string | FontVariant>): string {
  const variants = new Map<string, Set<string>>();
  for (const item of fonts) {
    const { family, weight = 400, italic = false } =
      typeof item === "string" ? { family: item } : item;
    if (!variants.has(family)) variants.set(family, new Set());
    variants.get(family)!.add(`${italic ? 1 : 0},${weight}`);
  }

  // Sorted and deduplicated so the same set always gives the same URL.
  const params = [...variants.keys()].sort().map((family) => {
    const name = family.replace(/ /g, "+");
    const axes = [...variants.get(family)!].sort();
    const defaultOnly = axes.length === 1 && axes[0] === "0,400";
    return defaultOnly ? `family=${name}` : `family=${name}:ital,wght@${axes.join(";")}`;
  });

  return `https://fonts.googleapis.com/css2?${params.join("&")}&display=swap`;
}
```

Note: the css2 API requires axis tuples sorted with all `0,` (upright) entries before `1,` (italic) and ascending weight within each; the string sort above gives exactly that for 3-digit weights.

- [ ] **Step 2: Pass variants from `Wordmark.tsx`.** Replace the `families` array:

```ts
  // The saved cards render in their own fonts and weights, so load those too.
  const fonts: (string | FontVariant)[] = [
    soul.font,
    fresh.font,
    ...saved.combos.flatMap((item) => {
      const combo = withDefaults(item);
      return [
        { family: combo.soul, weight: combo.soulWeight, italic: combo.soulItalic },
        { family: combo.fresh, weight: combo.freshWeight, italic: combo.freshItalic },
      ];
    }),
  ];
```

and `href={googleFontsUrl(fonts)}`. Import `type FontVariant` from `./catalog`.

- [ ] **Step 3: Manual check in the dev server.** `yarn cli start`, open `http://localhost:3000/experiments/logo`, confirm the page renders and the `<link>` href contains plain `family=...` entries (no axes) since no saved combo has a non-default weight yet. Temporarily edit one combo in `saved.json` to `"soulWeight": 700`, reload, confirm the href now has `:ital,wght@0,700` for that family and the card shows bold. Revert the edit.

- [ ] **Step 4: Lint and commit**

Run: `yarn cli lint`

```bash
git add src/app/experiments/logo/catalog.ts src/app/experiments/logo/Wordmark.tsx
git commit -m "feat(logo): request saved weights and styles from Google Fonts"
```

---

### Task 3: Font key and weight verification

**Files:**
- Modify: `scripts/fonts/files.ts:25-28,44-50`
- Modify: `scripts/fonts/build.ts:15-20`

**Interfaces:**
- Produces: `fontKey(config: FontConfig): string` from `files.ts` (e.g. `"playfairdisplay-700-italic"`), used as the `fonts` key in `logos.json` and as the glyph JSON basename. `buildFont` throws when the fetched font's weight class or italic flag disagrees with the config.

- [ ] **Step 1: Export `fontKey`** in `files.ts` and use it in `glyphDataPath`:

```ts
/** e.g. "playfairdisplay-700-italic". Also the glyph JSON's basename. */
export function fontKey(config: FontConfig) {
  return `${familySlug(config.family)}-${variant(config)}`;
}

/** e.g. src/fonts/generated/playfairdisplay-700-italic.json */
export function glyphDataPath(config: FontConfig) {
  return path.join(GENERATED_DIR, `${fontKey(config)}.json`);
}
```

- [ ] **Step 2: Verify weight and style in `buildFont`.** After the collection check:

```ts
  // Google serves the nearest instance when a family lacks the requested
  // one, which would silently build the wrong weight into the logos.
  const os2 = font["OS/2"];
  const weight = os2.usWeightClass;
  const italic = os2.fsSelection.italic || font.italicAngle !== 0;
  if (weight !== config.weight || italic !== (config.italic ?? false)) {
    throw new Error(
      `${fontLabel(config)}: fetched font is ${weight}${italic ? " italic" : ""}. ` +
        `Fix the weight/italic in fonts.config.ts or saved.json, or delete ` +
        `${fontPath(config)} and run with --refetch.`,
    );
  }
```

If `font["OS/2"]` does not typecheck against `@types/fontkit`, check `node_modules/@types/fontkit/index.d.ts` for the table accessor (`fsSelection`/`usWeightClass` are declared around lines 322–350) and adjust; do not cast to `any`.

- [ ] **Step 3: Verify against the existing fonts**

Run: `yarn cli fonts --force`
Expected: Archivo Black 400 and Playfair Display 700 italic both rebuild without error; `git diff --stat src/fonts/generated` shows no changes (same input, same output).

- [ ] **Step 4: Lint and commit**

Run: `yarn cli lint`

```bash
git add scripts/fonts/files.ts scripts/fonts/build.ts
git commit -m "feat(fonts): verify fetched weight and style, export fontKey"
```

---

### Task 4: Discover logo fonts from saved.json

**Files:**
- Create: `scripts/fonts/saved.ts`
- Modify: `scripts/commands/fonts.ts:104-119` (`selectFonts`)
- Commit: `assets/fonts/**`, `src/fonts/generated/*.json` for the new families

**Interfaces:**
- Consumes: `SavedCombo`, `withDefaults` from `src/app/experiments/logo/savedCombo.ts` (Task 1).
- Produces: `readSavedCombos(): Promise<Required<SavedCombo>[]>` and `savedFontConfigs(combos): FontConfig[]` from `scripts/fonts/saved.ts`; `savedPath` constant.

- [ ] **Step 1: Create `scripts/fonts/saved.ts`**

```ts
import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  type SavedCombo,
  withDefaults,
} from "../../src/app/experiments/logo/savedCombo";
import type { FontConfig } from "./types";

/** Logos saved by the logo experiment's dev-only route handler. */
export const savedPath = path.resolve(
  __dirname,
  "..",
  "..",
  "src",
  "app",
  "experiments",
  "logo",
  "saved.json",
);

/** Every saved combo with its defaults filled in. */
export async function readSavedCombos(): Promise<Required<SavedCombo>[]> {
  const combos = JSON.parse(await readFile(savedPath, "utf8")) as SavedCombo[];
  return combos.map(withDefaults);
}

/**
 * One config per distinct family, weight and style the saved logos use,
 * with the default character set.
 */
export function savedFontConfigs(combos: Required<SavedCombo>[]): FontConfig[] {
  const configs = new Map<string, FontConfig>();
  for (const combo of combos) {
    for (const [family, weight, italic] of [
      [combo.soul, combo.soulWeight, combo.soulItalic],
      [combo.fresh, combo.freshWeight, combo.freshItalic],
    ] as const) {
      const key = `${family}|${weight}|${italic}`;
      if (!configs.has(key)) configs.set(key, { family, weight, italic });
    }
  }
  return [...configs.values()];
}
```

- [ ] **Step 2: Union in `selectFonts`.** Make it async, combine configured and saved fonts (configured wins on the same family/weight/italic), and filter by name across the union:

```ts
/** Configured fonts plus those the saved logos use, or just the named families. */
async function selectFonts(families: string[]): Promise<FontConfig[]> {
  const all = [...fontConfigs];
  const seen = new Set(all.map(configKey));
  for (const config of savedFontConfigs(await readSavedCombos())) {
    if (!seen.has(configKey(config))) {
      seen.add(configKey(config));
      all.push(config);
    }
  }

  if (families.length === 0) return all;
  return families.flatMap((name) => {
    const matches = all.filter(
      (font) => font.family.toLowerCase() === name.toLowerCase(),
    );
    if (matches.length === 0) {
      const known = [...new Set(all.map((font) => font.family))].sort();
      throw new Error(
        `"${name}" is not in fonts.config.ts or saved.json. Known: ${known.join(", ")}`,
      );
    }
    return matches;
  });
}

function configKey({ family, weight, italic }: FontConfig) {
  return `${family}|${weight}|${italic ?? false}`;
}
```

Update the loop to `for (const config of await selectFonts(families))` and the `.argument` description to `"only these families (default: every font in fonts.config.ts and saved.json)"`.

- [ ] **Step 3: Run the full pipeline**

Run: `yarn cli fonts`
Expected: ~34 new families print `font fetched`, `licence fetched` (or `missing`), `glyphs built`. The two configured fonts and the catalog print `skipped`.

If a family fails the Task 3 weight check or Google returns 400, **stop and report** the family and error rather than relaxing the check — the spec defers that decision.

- [ ] **Step 4: Confirm idempotence**

Run: `yarn cli fonts` again.
Expected: every step `skipped (exists)`; `git status` shows only the new files from Step 3.

- [ ] **Step 5: Lint and commit** (the fonts, licences and JSON are meant to be committed)

Run: `yarn cli lint`

```bash
git add scripts/fonts/saved.ts scripts/commands/fonts.ts assets/fonts src/fonts/generated
git commit -m "feat(fonts): build every font the saved logos use"
```

---

### Task 5: Build logos.json

**Files:**
- Create: `src/logos/types.ts`
- Create: `scripts/fonts/logos.ts`
- Modify: `scripts/fonts/build.ts:160-180` (`formatFontData` → `formatShapes`)
- Modify: `scripts/fonts/files.ts` (`logosPath`)
- Modify: `scripts/commands/fonts.ts` (logos step after the catalog)
- Modify: `README.md:52-72`, `CLAUDE.md` (Fonts and glyphs section)
- Commit: `src/logos/generated/logos.json`

**Interfaces:**
- Consumes: `readSavedCombos` (Task 4), `fontKey`, `glyphDataPath` (Task 3), `layoutText` from `src/fonts/layout.ts`.
- Produces: `src/logos/types.ts` exactly as below; `buildLogos(combos): Promise<LogosData>` and `formatLogos(data): string` from `scripts/fonts/logos.ts`; `logosPath` from `files.ts`.

- [ ] **Step 1: Create `src/logos/types.ts`**

```ts
import type { Bounds, Shape } from "@/fonts/types";

/** e.g. "archivoblack-400", "playfairdisplay-700-italic". */
export type FontKey = string;

export interface LogoFont {
  family: string;
  weight: number;
  italic: boolean;
  unitsPerEm: number;
  /** Height of capital letters above the baseline, in font units. */
  capHeight: number;
  /**
   * Outlines in font units, y down, baseline at 0. Only the characters
   * some logo draws with this font.
   */
  glyphs: Record<string, Shape>;
}

export interface LogoGlyph {
  char: string;
  /** Pen position in CSS px; the baseline is at `y`. */
  x: number;
  y: number;
}

export interface LogoWord {
  fontKey: FontKey;
  /** Font size in CSS px. Shapes are scaled by size / unitsPerEm. */
  size: number;
  glyphs: LogoGlyph[];
}

export interface Logo {
  /** The SavedCombo id. */
  id: string;
  /** Whole logo in CSS px, origin at the start of "Soul" on the baseline. */
  bounds: Bounds;
  words: { soul: LogoWord; fresh: LogoWord };
}

/** Every saved logo, generated by `yarn cli fonts`. */
export interface LogosData {
  fonts: Record<FontKey, LogoFont>;
  logos: Logo[];
}
```

- [ ] **Step 2: Generalise the formatter in `build.ts`.** Rename the body of `formatFontData` to `formatShapes(value: unknown): string` (same regexes, `JSON.stringify(value, null, 2)`), export it, and keep `formatFontData(data: FontData)` as a one-line wrapper calling it.

- [ ] **Step 3: Add `logosPath` to `files.ts`**

```ts
/** Glyph shapes and positions for every saved logo. */
export const logosPath = path.join(ROOT, "src", "logos", "generated", "logos.json");
```

- [ ] **Step 4: Create `scripts/fonts/logos.ts`**

```ts
import { readFile } from "node:fs/promises";

import type { SavedCombo } from "../../src/app/experiments/logo/savedCombo";
import { layoutText } from "../../src/fonts/layout";
import type { Bounds, FontData } from "../../src/fonts/types";
import type { Logo, LogoFont, LogosData, LogoWord } from "../../src/logos/types";
import { formatShapes } from "./build";
import { fontKey, fontLabel, glyphDataPath } from "./files";
import type { FontConfig } from "./types";

const SOUL = "Soul";
const FRESH = "Fresh";

/**
 * Lay out every saved logo from the built glyph data. Glyph outlines are
 * stored once per font, and each logo refers to them by font key and
 * character.
 */
export async function buildLogos(combos: Required<SavedCombo>[]): Promise<LogosData> {
  const fonts: Record<string, LogoFont> = {};
  const cache = new Map<string, FontData>();

  // Load a font's JSON once and record the characters a word needs from it.
  const use = async (config: FontConfig, text: string) => {
    const key = fontKey(config);
    let data = cache.get(key);
    if (!data) {
      data = JSON.parse(await readFile(glyphDataPath(config), "utf8")) as FontData;
      cache.set(key, data);
      fonts[key] = {
        family: data.family,
        weight: data.weight,
        italic: data.italic,
        unitsPerEm: data.unitsPerEm,
        capHeight: data.capHeight,
        glyphs: {},
      };
    }
    for (const char of text) {
      if (!data.glyphs[char]) {
        throw new Error(`${fontLabel(config)} has no glyph for "${char}"`);
      }
      fonts[key].glyphs[char] = data.glyphs[char].shape;
    }
    return { key, data };
  };

  const logos: Logo[] = [];
  for (const combo of combos) {
    const soul = await use(
      { family: combo.soul, weight: combo.soulWeight, italic: combo.soulItalic },
      SOUL,
    );
    const fresh = await use(
      { family: combo.fresh, weight: combo.freshWeight, italic: combo.freshItalic },
      FRESH,
    );

    const soulLaid = layoutText(soul.data, SOUL, { size: combo.soulSize });
    const freshLaid = layoutText(fresh.data, FRESH, { size: combo.freshSize });
    // Same rule as the experiment's stage: "Fresh" follows "Soul" by the
    // gap, on the shared baseline, then shifts down by the offset.
    const freshX = soulLaid.width + combo.gap;
    const freshY = combo.offset;

    const soulWord: LogoWord = {
      fontKey: soul.key,
      size: combo.soulSize,
      glyphs: soulLaid.glyphs.map(({ char, x }) => ({ char, x, y: 0 })),
    };
    const freshWord: LogoWord = {
      fontKey: fresh.key,
      size: combo.freshSize,
      glyphs: freshLaid.glyphs.map(({ char, x }) => ({ char, x: x + freshX, y: freshY })),
    };

    logos.push({
      id: combo.id,
      bounds: union(wordBounds(soul.data, soulWord), wordBounds(fresh.data, freshWord)),
      words: { soul: soulWord, fresh: freshWord },
    });
  }

  // Stable key order so the file only changes when the logos do.
  for (const font of Object.values(fonts)) {
    font.glyphs = Object.fromEntries(Object.entries(font.glyphs).sort());
  }
  return { fonts: Object.fromEntries(Object.entries(fonts).sort()), logos };
}

/** Extent of a word's ink in CSS px. */
function wordBounds(font: FontData, word: LogoWord): Bounds {
  const scale = word.size / font.unitsPerEm;
  const boxes = word.glyphs.flatMap(({ char, x, y }) => {
    const b = font.glyphs[char].bounds;
    return b
      ? [{ x1: b.x1 * scale + x, y1: b.y1 * scale + y, x2: b.x2 * scale + x, y2: b.y2 * scale + y }]
      : [];
  });
  return boxes.reduce(union);
}

function union(a: Bounds, b: Bounds): Bounds {
  return {
    x1: Math.min(a.x1, b.x1),
    y1: Math.min(a.y1, b.y1),
    x2: Math.max(a.x2, b.x2),
    y2: Math.max(a.y2, b.y2),
  };
}

export function formatLogos(data: LogosData): string {
  return formatShapes(data);
}
```

`layoutText` skips characters the font lacks, so the `use()` check above is what turns a missing glyph into a build failure, as the spec requires. Round `bounds` and glyph `x`/`y` to 0.01 (`Math.round(n * 100) / 100`) before returning so the file is stable and small.

- [ ] **Step 5: Wire into the command.** In `scripts/commands/fonts.ts`, inside the `if (families.length === 0)` block after the catalog, always rebuild:

```ts
        console.log(color("bold", "Logos"));
        const combos = await readSavedCombos();
        const logos = await buildLogos(combos);
        await mkdir(path.dirname(logosPath), { recursive: true });
        await writeFileAtomic(logosPath, formatLogos(logos));
        step(
          "logos",
          done("built") +
            color("dim", ` (${logos.logos.length} logos, ${Object.keys(logos.fonts).length} fonts)`),
        );
```

Reuse the `combos` read for `selectFonts` too, so `saved.json` is read once (pass combos in, or read at the top of the action).

- [ ] **Step 6: Run it**

Run: `yarn cli fonts`
Expected: fonts skipped, catalog skipped, `logos built (33 logos, N fonts)`. Open `src/logos/generated/logos.json`: each font's `glyphs` has only characters from `SoulFresh`; the first logo (Anonymous Pro + League Script, gap −50, offset 24) has `words.fresh.glyphs[0].y === 24` and `words.fresh.glyphs[0].x` ≈ Soul width − 50.

Run: `yarn cli fonts` again → `git diff --stat src/logos` is empty.

- [ ] **Step 7: Docs.** In `README.md` "Fonts" section: say the full run also builds every font used by `src/app/experiments/logo/saved.json`, then `src/logos/generated/logos.json` (glyph shapes and positions per saved logo); fonts only the logos use need no export in `src/fonts/index.ts`. In `CLAUDE.md` "Fonts and glyphs": add the same two facts in one or two sentences.

- [ ] **Step 8: Lint and commit**

Run: `yarn cli lint`

```bash
git add src/logos/types.ts scripts/fonts/logos.ts scripts/fonts/build.ts scripts/fonts/files.ts scripts/commands/fonts.ts src/logos/generated/logos.json README.md CLAUDE.md
git commit -m "feat(logos): build logos.json from the saved logo combos"
```

---

### Task 6: `src/logos` module with `placeLogo`

**Files:**
- Modify: `src/fonts/layout.ts:56-64` (export `placeShape`)
- Create: `src/logos/index.ts`

**Interfaces:**
- Consumes: `LogosData`, `Logo`, `LogoWord` (Task 5), `Shape`.
- Produces: `placeShape(shape, scale, dx, dy = 0): Shape` from `src/fonts/layout.ts` (also exported via `src/fonts/index.ts`); from `src/logos/index.ts`: `logos: LogosData`, `placeLogo(logo: Logo, data?: LogosData): PlacedLogo`, `interface PlacedGlyph { char: string; shape: Shape }`, `interface PlacedLogo { bounds: Bounds; soul: PlacedGlyph[]; fresh: PlacedGlyph[] }`.

- [ ] **Step 1: Export the placing helper from `layout.ts`.** Rename `place` to `placeShape`, add `dy = 0`, export it, and update the call in `layoutText`:

```ts
/** `shape` scaled by `scale` and moved by `dx`, `dy`. */
export function placeShape(shape: Shape, scale: number, dx: number, dy = 0): Shape {
  return shape.map(
    ([command, ...points]) =>
      [
        command,
        ...points.map(([x, y]): Point => [x * scale + dx, y * scale + dy]),
      ] as Segment,
  );
}
```

Add `placeShape` to the `layoutText` re-export line in `src/fonts/index.ts`.

- [ ] **Step 2: Create `src/logos/index.ts`**

```ts
import { placeShape } from "@/fonts/layout";
import type { Bounds, Shape } from "@/fonts/types";

import data from "./generated/logos.json";
import type { Logo, LogosData, LogoWord } from "./types";

export * from "./types";

/** Every saved logo, from `yarn cli fonts`. */
export const logos = data as LogosData;

export interface PlacedGlyph {
  char: string;
  /** Outline scaled and moved into logo coordinates (CSS px). */
  shape: Shape;
}

export interface PlacedLogo {
  bounds: Bounds;
  soul: PlacedGlyph[];
  fresh: PlacedGlyph[];
}

/**
 * Resolve a logo's glyph references into drawable shapes, one per letter,
 * so callers can animate words or individual characters.
 */
export function placeLogo(logo: Logo, source: LogosData = logos): PlacedLogo {
  return {
    bounds: logo.bounds,
    soul: placeWord(logo.words.soul, source),
    fresh: placeWord(logo.words.fresh, source),
  };
}

function placeWord(word: LogoWord, source: LogosData): PlacedGlyph[] {
  const font = source.fonts[word.fontKey];
  if (!font) throw new Error(`logos.json has no font "${word.fontKey}"`);
  const scale = word.size / font.unitsPerEm;
  return word.glyphs.map(({ char, x, y }) => ({
    char,
    shape: placeShape(font.glyphs[char], scale, x, y),
  }));
}
```

If the JSON import does not satisfy `LogosData` structurally (tuple `Segment` types vs. inferred arrays), cast via `data as unknown as LogosData`, matching how `src/fonts/index.ts` casts its JSON.

- [ ] **Step 3: Quick runtime check** with tsx from the repo root (tsx does not resolve `@/`, so use a relative import in this one-off):

```bash
yarn tsx -e 'import { logos, placeLogo } from "./src/logos/index.ts"; const p = placeLogo(logos.logos[0]); console.log(p.soul.map(g=>g.char).join(""), p.fresh.map(g=>g.char).join(""), p.bounds, p.fresh[0].shape[0]);'
```

If `@/` imports in `src/logos/index.ts` make this fail under tsx, switch them to relative imports (`../fonts/layout`, `../fonts/types`) — the stretch experiment already uses relative imports into `src/fonts`.

Expected: `Soul Fresh { x1, y1, x2, y2 } [ 'M', [x, y] ]` with the first "F" point near `x ≈ fresh x`, `y ≈ offset − something`.

- [ ] **Step 4: Lint and commit**

Run: `yarn cli lint`

```bash
git add src/fonts/layout.ts src/fonts/index.ts src/logos/index.ts
git commit -m "feat(logos): placeLogo resolves saved logos into letter shapes"
```

---

### Task 7: HTML vs outline comparison page

**Files:**
- Create: `src/app/experiments/logo/compare/page.dev.tsx`
- Create: `src/app/experiments/logo/compare/Compare.tsx`
- Create: `src/app/experiments/logo/compare/compare.module.scss`

**Interfaces:**
- Consumes: `logos`, `placeLogo` (Task 6); `toPathData` from `src/app/experiments/stretch/stretch.ts`; `googleFontsUrl`, `FontVariant` (Task 2); `withDefaults`, `SavedCombo` (Task 1).

- [ ] **Step 1: `page.dev.tsx`** mirrors `../page.dev.tsx`:

```tsx
import { Compare } from "./Compare";

export default function CompareExperiment() {
  return (
    <main>
      <a href="/experiments/logo">&larr; Logo</a>
      <Compare />
    </main>
  );
}
```

- [ ] **Step 2: `Compare.tsx`.** A client component. For each saved combo (import `saved.json` statically — it is dev-only) render a row: the HTML wordmark (same spans and styles as `SavedCombos.tsx`, full size, `lineHeight: 1`) with an absolutely positioned `<svg>` overlay drawing `placeLogo()` in a translucent contrasting colour, and a numeric readout of the drift.

Alignment: the SVG's origin must sit at the "Soul" span's left edge on the text baseline. Measure the baseline with a zero-size inline-block marker (an inline-block with no content sits on the baseline), then position the SVG with `top`/`left` from those rects. Measure widths with `getBoundingClientRect()` on the "Soul" span and compare to the outline's Soul width (`words.fresh.glyphs[0].x − gap`, or compute from the last soul glyph; simplest is to compare the "Fresh" start: HTML `freshRect.left − soulRect.left` vs `logo.words.fresh.glyphs[0].x` minus that glyph's left side bearing — so instead compare whole-word advance: `soulRect.width` vs `soulAdvance`). Expose `soulAdvance` by adding a `width: number` to `LogoWord`? **No** — keep the schema; compute it on the page as `fresh.glyphs[0].x - combo.gap`, which equals `soulLaid.width` by construction in Task 5.

```tsx
"use client";

import React from "react";

import { toPathData } from "@/app/experiments/stretch/stretch";
import { logos, placeLogo } from "@/logos";

import { type FontVariant, googleFontsUrl } from "../catalog";
import saved from "../saved.json";
import { type SavedCombo, withDefaults } from "../savedCombo";
import styles from "./compare.module.scss";

const combos = (saved as SavedCombo[]).map(withDefaults);

/** Each saved logo as HTML text with its outline shapes drawn on top. */
export function Compare() {
  const fonts: FontVariant[] = combos.flatMap((c) => [
    { family: c.soul, weight: c.soulWeight, italic: c.soulItalic },
    { family: c.fresh, weight: c.freshWeight, italic: c.freshItalic },
  ]);
  return (
    <>
      <link rel="stylesheet" href={googleFontsUrl(fonts)} precedence="default" />
      <ul className={styles.list}>
        {combos.map((combo) => {
          const logo = logos.logos.find((l) => l.id === combo.id);
          return logo ? <Row key={combo.id} combo={combo} logo={logo} /> : null;
        })}
      </ul>
    </>
  );
}

function Row({ combo, logo }: { combo: Required<SavedCombo>; logo: (typeof logos.logos)[number] }) {
  const soulRef = React.useRef<HTMLSpanElement>(null);
  const markRef = React.useRef<HTMLSpanElement>(null);
  const rowRef = React.useRef<HTMLLIElement>(null);
  const [m, setM] = React.useState<{ left: number; baseline: number; soulWidth: number } | null>(null);

  // Measure after fonts load; re-measure when the webfont swaps in.
  React.useEffect(() => {
    const measure = () => {
      const row = rowRef.current!.getBoundingClientRect();
      const soul = soulRef.current!.getBoundingClientRect();
      const mark = markRef.current!.getBoundingClientRect();
      setM({ left: soul.left - row.left, baseline: mark.top - row.top, soulWidth: soul.width });
    };
    measure();
    document.fonts.ready.then(measure);
  }, []);

  const placed = placeLogo(logo);
  const outlineSoulWidth = logo.words.fresh.glyphs[0].x - combo.gap;
  const { bounds } = logo;

  return (
    <li ref={rowRef} className={styles.row}>
      <span className={styles.wordmark}>
        <span ref={soulRef} style={{ fontFamily: `"${combo.soul}"`, fontSize: combo.soulSize, fontWeight: combo.soulWeight, fontStyle: combo.soulItalic ? "italic" : "normal" }}>
          Soul
        </span>
        <span ref={markRef} className={styles.baseline} />
        <span style={{ fontFamily: `"${combo.fresh}"`, fontSize: combo.freshSize, fontWeight: combo.freshWeight, fontStyle: combo.freshItalic ? "italic" : "normal", marginLeft: combo.gap, position: "relative", top: combo.offset }}>
          Fresh
        </span>
      </span>
      {m && (
        <svg
          className={styles.outline}
          style={{ left: m.left + bounds.x1, top: m.baseline + bounds.y1 }}
          width={bounds.x2 - bounds.x1}
          height={bounds.y2 - bounds.y1}
          viewBox={`${bounds.x1} ${bounds.y1} ${bounds.x2 - bounds.x1} ${bounds.y2 - bounds.y1}`}
        >
          {[...placed.soul, ...placed.fresh].map((g, i) => (
            <path key={i} d={toPathData(g.shape)} />
          ))}
        </svg>
      )}
      <span className={styles.readout}>
        {combo.soul} + {combo.fresh} · Soul advance html {m?.soulWidth.toFixed(1)}px / outline {outlineSoulWidth.toFixed(1)}px
        {m && ` · drift ${(m.soulWidth - outlineSoulWidth).toFixed(1)}px`}
      </span>
    </li>
  );
}
```

`compare.module.scss`: `.row { position: relative; padding: 2rem 1rem; }`, `.wordmark { line-height: 1; white-space: nowrap; }`, `.baseline { display: inline-block; width: 0; height: 0; }`, `.outline { position: absolute; fill: rgba(255, 0, 128, 0.45); pointer-events: none; }`, `.readout { display: block; font: 12px monospace; opacity: 0.7; }`.

- [ ] **Step 3: Check in the browser.** `yarn cli start`, open `http://localhost:3000/experiments/logo/compare`. Expected: for every row the magenta outlines sit on the black text, and the drift readout is within ±2px. Note any row with larger drift in the task report with its family names — do not "fix" by fudging the data; it indicates a layout bug to investigate.

- [ ] **Step 4: Lint and commit**

Run: `yarn cli lint`

```bash
git add src/app/experiments/logo/compare
git commit -m "feat(logo): dev page comparing HTML text with built outlines"
```

---

## Self-review

- **Spec coverage:** SavedCombo fields and defaults (T1); experiment renders weight/style and requests axes (T1, T2); discovery from saved.json with configured-wins dedupe and name filter (T4); weight verification failing loudly (T3); logos.json build on full run, missing-glyph failure, stable formatting, schema (T5); `src/logos` module and `placeShape` sharing (T6); verification page and idempotence checks (T4, T5, T7); docs (T5). Out-of-scope items untouched.
- **Type consistency:** `fontKey`, `glyphDataPath`, `readSavedCombos`, `savedFontConfigs`, `buildLogos`, `formatLogos`, `formatShapes`, `logosPath`, `placeShape`, `placeLogo`, `LogoWord.glyphs[].{char,x,y}` are used with the same names and shapes across tasks.
