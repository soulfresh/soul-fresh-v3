# Homepage Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the homepage experiment the site's homepage at `src/app/page.tsx`, move the building blocks it ships into `src/components`, and delete the legacy jQuery homepage with every file, style and dependency only it used.

**Architecture:** `src/components` gains feature folders (`homepage`, `header`, `projects`, `project`, `about`, `reveal`, `motion`, `panel`) holding what the site ships; `src/app/experiments` keeps the prototype pages, their settings panels, preset editors and dev-only route handlers, importing the building blocks from `@/components`. Presets JSON moves beside the components that read it and the dev routes write there. The dev-only settings panel stays on the homepage behind its `NODE_ENV` gate.

**Tech Stack:** Next.js 16 (App Router, `output: "export"`, Turbopack), React 19, strict TypeScript, Sass modules, Yarn 4, Node 22. No test framework: `yarn cli lint` (tsc then ESLint) and `yarn cli build` are the checks. Browser checks use the Chrome DevTools MCP tools.

Spec: `docs/superpowers/specs/2026-12-04-homepage-migration-design.md`.

## Global Constraints

- Work on the `feat/new-homepage` branch. Commit after each task. **Never push.**
- **Never run `yarn cli build` while the dev server is running** (the build clears `dist/`, which the dev server works in). Stop the dev server first; start it again afterwards if a task needs it.
- After editing `src/style/_variables.scss`, stop the dev server and delete `dist/dev` before starting it again (Turbopack's cache doesn't track the Sass load path).
- Production code (`src/app/page.tsx`, `src/app/layout.tsx`, anything under `src/components`, `src/fonts`, `src/logos`) must never import from `src/app/experiments`.
- Every experiment page listed in `src/app/experiments/page.dev.tsx` must keep working, except Homepage, which goes.
- Imports from another folder under `src/components` use the `@/components/...` alias; imports within the same folder stay relative (`./name`). Sass `@use` of another folder's partial uses a relative path (Sass does not know the `@/` alias).
- Use `git mv` for moves so history follows.
- `yarn cli lint` must pass at the end of every task.
- Commit messages: Conventional Commits (`refactor:`, `feat:`, `chore:`, `docs:`), ending with the line `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`.
- The project uses `./sf <command>` as a shortcut for `yarn cli <command>`; either is fine.

---

### Task 1: Move the building blocks into `src/components` with the codemod

The codemod below has been validated on this tree: after it runs, `tsc` and ESLint pass with no further edits. It leaves five imports from `src/components` into `src/app/experiments`, which Tasks 2 and 3 remove by splitting files. It also prints them.

**Files:**
- Move (via the script): 93 files from `src/app/experiments/...` into `src/components/{homepage,header,projects,project,about,reveal,motion,panel}/` (the full list is `MOVES` in the script).
- Modify: every `.ts`/`.tsx` under `src` whose imports pointed at a moved file (the script rewrites them), plus four Sass files by hand:
  - `src/components/homepage/homepage.module.scss`
  - `src/components/about/about.module.scss`
  - `src/components/projects/projects.module.scss`
  - `src/app/experiments/(prototypes)/details/details.module.scss`

**Interfaces:**
- Produces: the folder layout every later task imports from, e.g. `@/components/header/presets` (`PRESETS: HeaderPreset[]`), `@/components/projects/presets` (`PRESETS: ProjectsPreset[]`), `@/components/project/ProjectSettings` (`ProjectSettingsProvider`, `useProjectSettings`, and until Task 2 also the `ProjectSettings` panel), `@/components/panel/Panel`, `@/components/panel/NoJsToggle`, `@/components/motion/easings`.

- [ ] **Step 1: Save the codemod**

Write this file to your scratchpad directory (not into the repo) as `move.mjs`:

```js
// One-off codemod for the homepage migration. Run from the repo root with
// `node move.mjs`. Moves the files in MOVES with `git mv`, then rewrites every
// import specifier in src/**/*.{ts,tsx,scss} that pointed at a moved file
// (or that lives in a moved file) so it resolves again. Cross-folder imports
// of components use the `@/` alias; same-folder imports stay relative.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const P = "src/app/experiments/(prototypes)";
const X = "src/app/experiments";
const C = "src/components";

/** old repo-relative path -> new repo-relative path */
const MOVES = {
  // homepage
  [`${X}/homepage/HomepageHeader.tsx`]: `${C}/homepage/HomepageHeader.tsx`,
  [`${X}/homepage/HomepageProjects.tsx`]: `${C}/homepage/HomepageProjects.tsx`,
  [`${X}/homepage/HomepageDrawing.tsx`]: `${C}/homepage/HomepageDrawing.tsx`,
  [`${X}/homepage/HomepageSettings.tsx`]: `${C}/homepage/HomepageSettings.tsx`,
  [`${X}/homepage/HueStyles.tsx`]: `${C}/homepage/HueStyles.tsx`,
  [`${X}/homepage/ProjectColors.tsx`]: `${C}/homepage/ProjectColors.tsx`,
  [`${X}/homepage/RandomChoices.tsx`]: `${C}/homepage/RandomChoices.tsx`,
  [`${X}/homepage/choices.ts`]: `${C}/homepage/choices.ts`,
  [`${X}/homepage/usePageChoice.ts`]: `${C}/homepage/usePageChoice.ts`,
  [`${X}/homepage/homepage.module.scss`]: `${C}/homepage/homepage.module.scss`,
  // header
  ...Object.fromEntries(
    [
      "CornerHeader.tsx", "Header.tsx", "HeroLogo.tsx", "LogoChoice.tsx",
      "LogoWord.tsx", "PhaseControls.tsx", "Tagline.tsx", "WordMotion.tsx",
      "calSansLayout.ts", "headerLayout.ts", "hues.json", "hues.ts",
      "logoMotion.ts", "pathGlyphs.ts", "presets.json", "presets.ts",
      "readLogo.ts", "settings.ts", "stretchWord.ts", "taglineMotion.ts",
      "useTimeline.ts", "header.module.scss", "logo-choice.module.scss",
    ].map((f) => [`${P}/header/${f}`, `${C}/header/${f}`]),
  ),
  // projects
  ...Object.fromEntries(
    ["ProjectList.tsx", "ProjectYears.tsx", "projects.module.scss", "presets.json", "presets.ts"]
      .map((f) => [`${P}/projects/${f}`, `${C}/projects/${f}`]),
  ),
  // project
  ...Object.fromEntries(
    [
      "Project.tsx", "ProjectTitle.tsx", "ProjectDetails.tsx", "ProjectVideo.tsx",
      "ProjectMotion.tsx", "VideoMotion.tsx", "VideoPlayback.tsx", "DetailsFade.tsx",
      "ScrollSpring.tsx", "presets.ts", "project.module.scss", "_layout.scss",
      "ProjectSettings.tsx",
    ].map((f) => [`${P}/project/${f}`, `${C}/project/${f}`]),
  ),
  // about
  ...Object.fromEntries(
    ["About.tsx", "AboutTitle.tsx", "EmailCopy.tsx", "YearsSince.tsx", "emailLayout.ts", "about.module.scss"]
      .map((f) => [`${P}/about/${f}`, `${C}/about/${f}`]),
  ),
  // reveal
  ...Object.fromEntries(
    ["RevealVideo.tsx", "revealMotion.ts", "settings.ts", "videoSize.ts", "videoSources.ts", "presets.json", "reveal.module.scss"]
      .map((f) => [`${P}/reveal/${f}`, `${C}/reveal/${f}`]),
  ),
  // motion
  [`${P}/stretch/stretch.ts`]: `${C}/motion/stretch.ts`,
  [`${P}/morph/morph.ts`]: `${C}/motion/morph.ts`,
  [`${X}/easings.ts`]: `${C}/motion/easings.ts`,
  [`${X}/stagger.ts`]: `${C}/motion/stagger.ts`,
  [`${X}/MorphingRect.tsx`]: `${C}/motion/MorphingRect.tsx`,
  [`${X}/useNearView.ts`]: `${C}/motion/useNearView.ts`,
  [`${X}/useCssFlag.ts`]: `${C}/motion/useCssFlag.ts`,
  // panel
  ...Object.fromEntries(
    [
      "Panel.tsx", "PanelSection.tsx", "panel.module.scss", "Range.tsx", "EasingSelect.tsx",
      "NoJsToggle.tsx", "MorphControls.tsx", "PointsOverlay.tsx", "points-overlay.module.scss",
      "FullWindowDrawing.tsx", "full-window-drawing.module.scss",
    ].map((f) => [`${X}/${f}`, `${C}/panel/${f}`]),
  ),
};

const root = process.cwd();
const exists = (p) => fs.existsSync(path.join(root, p));
const isFile = (p) => exists(p) && fs.statSync(path.join(root, p)).isFile();

// 1. Move.
for (const [from, to] of Object.entries(MOVES)) {
  if (!exists(from)) {
    if (exists(to)) continue; // already moved
    throw new Error(`Missing: ${from}`);
  }
  fs.mkdirSync(path.dirname(path.join(root, to)), { recursive: true });
  execFileSync("git", ["mv", from, to], { stdio: "inherit" });
}
const NEW_TO_OLD = Object.fromEntries(Object.entries(MOVES).map(([a, b]) => [b, a]));

// 2. Rewrite imports.
const EXTS = ["", ".ts", ".tsx", ".js", ".jsx", ".json", "/index.ts", "/index.tsx"];
function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.(tsx?|scss)$/.test(e.name)) yield p;
  }
}
/** Resolve `spec` from the importer's OLD location to an old repo-relative file path, or null. */
function resolveOld(oldImporter, spec) {
  let base;
  if (spec.startsWith("@/")) base = path.join("src", spec.slice(2));
  else if (spec.startsWith(".")) base = path.normalize(path.join(path.dirname(oldImporter), spec));
  else return null;
  for (const e of EXTS) {
    const cand = base + e;
    if (MOVES[cand] || isFile(cand)) return cand;
  }
  return null;
}
/** The specifier for `target` (new repo-relative path) from `importer` (new repo-relative path), keeping the original's extension style. */
function newSpec(importer, target, spec) {
  const hadExt = /\.(json|scss|ts|tsx|js)$/.test(spec);
  let t = target;
  if (!hadExt) t = t.replace(/\.(tsx?|jsx?)$/, "").replace(/\/index$/, "");
  const sameDir = path.dirname(importer) === path.dirname(target);
  const targetInComponents = t.startsWith("src/components/") || t.startsWith("src/fonts/") || t.startsWith("src/logos/");
  if (sameDir || !targetInComponents) {
    let rel = path.relative(path.dirname(importer), t);
    if (!rel.startsWith(".")) rel = "./" + rel;
    return rel;
  }
  return "@/" + t.slice("src/".length);
}
const problems = [];
let changed = 0;
for (const abs of walk(path.join(root, "src"))) {
  const file = path.relative(root, abs);
  const oldFile = NEW_TO_OLD[file] ?? file;
  let src = fs.readFileSync(abs, "utf8");
  const before = src;
  src = src.replace(/(from\s*|import\s*|import\()\s*(["'])([^"']+)\2/g, (m, pre, q, spec) => {
    const oldTarget = resolveOld(oldFile, spec);
    if (!oldTarget) return m;
    const target = MOVES[oldTarget] ?? oldTarget;
    if (target === oldTarget && oldFile === file) return m; // nothing moved
    if (target.startsWith("src/app/experiments") && file.startsWith("src/components")) {
      problems.push(`${file} imports experiment file ${target} (${spec})`);
    }
    return `${pre}${q}${newSpec(file, target, spec)}${q}`;
  });
  if (src !== before) { fs.writeFileSync(abs, src); changed++; }
}
console.log(`Rewrote imports in ${changed} files.`);
if (problems.length) { console.log("Components importing experiments (fix by hand):\n  " + problems.join("\n  ")); }
```

- [ ] **Step 2: Run it from the repo root**

```bash
node /path/to/scratchpad/move.mjs
```

Expected output: `Rewrote imports in 61 files.` followed by exactly these five lines under "Components importing experiments (fix by hand)":

```
src/components/project/Project.tsx imports experiment file src/app/experiments/(prototypes)/reveal/RevealPrototype.tsx (../reveal/RevealPrototype)
src/components/project/ProjectSettings.tsx imports experiment file src/app/experiments/logo/useFavorites.ts (../../logo/useFavorites)
src/components/project/ProjectSettings.tsx imports experiment file src/app/experiments/PresetControls.tsx (../../PresetControls)
src/components/project/ProjectVideo.tsx imports experiment file src/app/experiments/(prototypes)/reveal/RevealPrototype.tsx (../reveal/RevealPrototype)
src/components/projects/ProjectYears.tsx imports experiment file src/app/experiments/logo/catalog.ts (../../logo/catalog)
```

Those five are expected and are fixed in Tasks 2 and 3. Anything else listed means a file was added since the plan was written: fix it by hand the same way.

Check `git status`: the moved files show as renames (`R`), and `src/app/experiments/(prototypes)/stretch/` and `morph/` still hold their `*Prototype.tsx`, `page.dev.tsx` and Sass.

- [ ] **Step 3: Fix the Sass `@use` paths by hand**

The codemod rewrites only JS imports. Edit these `@use` lines:

`src/components/homepage/homepage.module.scss`, line 1: `@use '../(prototypes)/project/layout';` → `@use '../project/layout';`

`src/components/about/about.module.scss`, line 2: `@use '../project/layout';` stays as it is (about and project are siblings under components now).

`src/components/projects/projects.module.scss`, line 2: `@use '../project/layout';` stays as it is.

`src/app/experiments/(prototypes)/details/details.module.scss`, line 2: `@use '../project/layout';` → `@use '../../../../components/project/layout';`

Confirm with:

```bash
grep -rn "@use '\.\." src --include='*.scss'
```

Expected: the four lines above, nothing pointing at `(prototypes)/project`.

- [ ] **Step 4: Typecheck and lint**

```bash
yarn cli lint
```

Expected: tsc reports no errors and ESLint reports nothing.

- [ ] **Step 5: Build**

Stop the dev server if it is running, then:

```bash
yarn cli build
```

Expected: `✓ Compiled successfully`, a static export into `dist/`, no Sass "Can't find stylesheet" errors. If `about.module.scss` or `details.module.scss` fails to find `layout`, check the relative path from Step 3.

- [ ] **Step 6: Commit**

```bash
git add -A src
git commit -m "refactor: move the homepage's building blocks into src/components

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 2: Split the project settings panel from its provider

`src/components/project/ProjectSettings.tsx` holds both the dev-only panel (which reads the logo experiment's favorites and saves presets through `PresetControls`) and the context provider the homepage uses. The panel moves back into the projects prototype as `ProjectSettingsPanel.tsx`; the provider, types and defaults stay in components.

**Files:**
- Modify: `src/components/project/ProjectSettings.tsx` (remove the panel, `PresetSelect`, `FavoriteFontSelect`; export the defaults)
- Create: `src/app/experiments/(prototypes)/projects/ProjectSettingsPanel.tsx`
- Modify: `src/app/experiments/(prototypes)/projects/page.dev.tsx`, `src/app/experiments/(prototypes)/details/page.dev.tsx` (import the panel from its new file)

**Interfaces:**
- Produces from `@/components/project/ProjectSettings`: `YEARS_BLENDS: readonly string[]`, `type YearsBlend`, `interface YearsSettings`, `DEFAULT_TITLE: RiseSettings`, `DEFAULT_YEARS: YearsSettings`, `interface ProjectsSnapshot`, `interface ProjectsPreset`, `ProjectSettingsProvider({ snapshot, children })`, `useProjectSettings()`, `byName<T extends { name: string }>(presets: T[], name?: string): T`.
- Produces from `src/app/experiments/(prototypes)/projects/ProjectSettingsPanel.tsx`: `ProjectSettings({ years?: boolean; presets?: string; children })`, the same component and name as before.

- [ ] **Step 1: Read the current file**

Read `src/components/project/ProjectSettings.tsx` in full (about 425 lines). Its sections, by what they export today: `YEARS_BLENDS`/`YearsBlend`/`YearsSettings`, `DEFAULT_TITLE`, `DEFAULT_YEARS`, `Settings`, `ProjectsSnapshot`, `ProjectsPreset`, `SettingsContext`, the `ProjectSettings` panel component, `ProjectSettingsProvider`, `byName`, `PresetSelect`, `FavoriteFontSelect`, `useProjectSettings`.

- [ ] **Step 2: Create the panel file in the projects prototype**

Create `src/app/experiments/(prototypes)/projects/ProjectSettingsPanel.tsx` with the panel component and its two private pickers, moved verbatim from the components file, with this import block:

```tsx
"use client";

import React from "react";

import { TaglineMotionControls } from "@/components/header/Tagline";
import { EasingSelect } from "@/components/panel/EasingSelect";
import { NoJsToggle, useEnhanced } from "@/components/panel/NoJsToggle";
import { Panel } from "@/components/panel/Panel";
import panelStyles from "@/components/panel/panel.module.scss";
import { PanelSection } from "@/components/panel/PanelSection";
import { Range } from "@/components/panel/Range";
import { PRESETS as REVEAL_PRESETS } from "@/components/project/presets";
import {
  byName,
  DEFAULT_TITLE,
  DEFAULT_YEARS,
  ProjectSettingsProvider,
  YEARS_BLENDS,
  type ProjectsSnapshot,
  type YearsBlend,
  type YearsSettings,
} from "@/components/project/ProjectSettings";
import { DEFAULT_SPRING, type SpringSettings } from "@/components/project/ScrollSpring";

import { useFavorites } from "../../logo/useFavorites";
import { PresetControls } from "../../PresetControls";
```

The file's body is, in order: the doc comment and `export function ProjectSettings({ years: showYears, presets, children }) { ... }` exactly as it is today, then `function PresetSelect(...)` and `function FavoriteFontSelect(...)` verbatim. The body references `Partial<SpringSettings>`, `Partial<YearsSettings>`, `snapshot: ProjectsSnapshot` and `loadSnapshot(saved: ProjectsSnapshot)`, which is why those types are imported.

- [ ] **Step 3: Reduce the components file to the provider**

Edit `src/components/project/ProjectSettings.tsx`:

1. Replace the import block with:

```tsx
"use client";

import React from "react";

import type { EasingName } from "@/components/motion/easings";
import type { RiseSettings } from "@/components/header/taglineMotion";
import { DEFAULT_SETTINGS, type RevealSettings } from "@/components/reveal/settings";

import { PRESETS as REVEAL_PRESETS } from "./presets";
import { DEFAULT_SPRING, type SpringSettings } from "./ScrollSpring";
```

2. Export what the panel now imports: `export const YEARS_BLENDS`, `export type YearsBlend`, `export const DEFAULT_TITLE`, `export const DEFAULT_YEARS`, `export function byName`.
3. Delete the `ProjectSettings` panel component (from its doc comment through its closing brace), `PresetSelect` and `FavoriteFontSelect`.
4. Update the file's remaining doc comments: the provider's comment already says "with no panel: a projects preset, as the homepage uses one"; add to it "The panel that edits these settings is `ProjectSettingsPanel` in the projects prototype."

- [ ] **Step 4: Point the prototype pages at the panel**

In `src/app/experiments/(prototypes)/projects/page.dev.tsx` replace

```tsx
import { ProjectSettings } from "@/components/project/ProjectSettings";
```

with

```tsx
import { ProjectSettings } from "./ProjectSettingsPanel";
```

In `src/app/experiments/(prototypes)/details/page.dev.tsx`, the codemod rewrote line 5 to `import { ProjectSettings } from "@/components/project/ProjectSettings";`; change it to `import { ProjectSettings } from "../projects/ProjectSettingsPanel";`.

Then confirm nothing else imports the panel from components:

```bash
grep -rn "ProjectSettings\b" src --include='*.tsx' --include='*.ts' | grep import | grep -v "ProjectSettingsProvider\|useProjectSettings\|ProjectSettingsPanel\|components/project/ProjectSettings.tsx"
```

Expected: only the two prototype pages, importing from `ProjectSettingsPanel`.

- [ ] **Step 5: Lint and build**

```bash
yarn cli lint
yarn cli build
```

Expected: both clean. A likely lint error is an unused import in one of the two files: remove it.

- [ ] **Step 6: Confirm the boundary shrank**

```bash
grep -rn "app/experiments" src/components src/fonts src/logos
```

Expected: exactly three lines, all `RevealPrototype` or `logo/catalog` (fixed in Task 3).

- [ ] **Step 7: Commit**

```bash
git add -A src
git commit -m "refactor(project): split the settings panel from its provider

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 3: Move `RevealItem` and `googleFontsUrl` out of the experiments

**Files:**
- Create: `src/components/reveal/RevealItem.ts`
- Create: `src/fonts/googleFonts.ts`
- Modify: `src/app/experiments/(prototypes)/reveal/RevealPrototype.tsx`, `src/app/experiments/(prototypes)/reveal/page.dev.tsx`, `src/components/project/Project.tsx`, `src/components/project/ProjectVideo.tsx`, `src/components/projects/ProjectYears.tsx`, `src/app/experiments/logo/catalog.ts`, `src/app/experiments/logo/Wordmark.tsx`, `src/app/experiments/logo/compare/Compare.tsx`, `src/app/experiments/(prototypes)/header/TextTagline.tsx`

**Interfaces:**
- Produces: `@/components/reveal/RevealItem` exporting `interface RevealItem extends Size { id: string; name: string; sources: VideoSource[]; poster?: string }`; `@/fonts/googleFonts` exporting `interface FontVariant { family: string; weight?: number; italic?: boolean }` and `googleFontsUrl(fonts: Iterable<string | FontVariant>): string`.

- [ ] **Step 1: Create `RevealItem.ts`**

```ts
import type { VideoSource } from "./videoSources";
import type { Size } from "./videoSize";

/** A project video the reveal shows: its natural size, sources and poster. */
export interface RevealItem extends Size {
  id: string;
  name: string;
  sources: VideoSource[];
  poster?: string;
}
```

- [ ] **Step 2: Use it everywhere**

In `src/app/experiments/(prototypes)/reveal/RevealPrototype.tsx`: delete the `export interface RevealItem extends Size { ... }` block (lines 33–38 today) and add `import type { RevealItem } from "@/components/reveal/RevealItem";` to the imports. If `Size` is no longer referenced in the file, drop its import too.

In `src/app/experiments/(prototypes)/reveal/page.dev.tsx`: change `import { RevealPrototype, type RevealItem } from "./RevealPrototype";` to two imports: `import { RevealPrototype } from "./RevealPrototype";` and `import type { RevealItem } from "@/components/reveal/RevealItem";`.

In `src/components/project/Project.tsx` and `src/components/project/ProjectVideo.tsx`: change the `RevealItem` import's source from the experiments path (`../../app/experiments/(prototypes)/reveal/RevealPrototype`) to `@/components/reveal/RevealItem`.

- [ ] **Step 3: Create `src/fonts/googleFonts.ts`**

Move the `FontVariant` interface and `googleFontsUrl` function (with their doc comments, from "A family at one weight and style" to the end of the function) verbatim out of `src/app/experiments/logo/catalog.ts` into:

```ts
/** A family at one weight and style. Missing fields mean Google's default. */
export interface FontVariant {
  family: string;
  weight?: number;
  italic?: boolean;
}

/**
 * Google Fonts stylesheet URL for each family and variant. ...(doc comment as today)
 */
export function googleFontsUrl(fonts: Iterable<string | FontVariant>): string {
  ...(body as today)
}
```

- [ ] **Step 4: Update the importers**

- `src/components/projects/ProjectYears.tsx`: `import { googleFontsUrl } from "@/fonts/googleFonts";` (replacing the experiments path).
- `src/app/experiments/logo/Wordmark.tsx`: remove `type FontVariant` and `googleFontsUrl` from the `./catalog` import and add `import { type FontVariant, googleFontsUrl } from "@/fonts/googleFonts";`.
- `src/app/experiments/logo/compare/Compare.tsx`: replace `import { type FontVariant, googleFontsUrl } from "../catalog";` with `import { type FontVariant, googleFontsUrl } from "@/fonts/googleFonts";`.
- `src/app/experiments/(prototypes)/header/TextTagline.tsx`: remove `googleFontsUrl` from the `../../logo/catalog` import and add `import { googleFontsUrl } from "@/fonts/googleFonts";`.

- [ ] **Step 5: Verify the boundary is closed**

```bash
grep -rn "app/experiments" src/components src/fonts src/logos src/app/page.tsx src/app/layout.tsx
yarn cli lint
yarn cli build
```

Expected: the grep prints nothing; lint and build are clean.

- [ ] **Step 6: Commit**

```bash
git add -A src
git commit -m "refactor: move RevealItem and googleFontsUrl out of the experiments

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 4: Point the dev-only preset routes at the presets' new homes

`jsonFileHandlers(name)` resolves `name` under `src/app/experiments/`. The header, hues, projects and reveal presets now live under `src/components/`, so it resolves under `src/` instead and every route passes the full path from there.

**Files:**
- Modify: `src/app/experiments/jsonFile.ts`
- Modify: the six `route.dev.ts` files: `src/app/experiments/(prototypes)/header/presets/`, `.../header/hues/`, `.../projects/presets/`, `.../reveal/presets/`, `src/app/experiments/logo/saved/`, `src/app/experiments/logo/favorites/`

**Interfaces:**
- Produces: `jsonFileHandlers(name: string)` where `name` is relative to `src/`, e.g. `"components/header/presets.json"`.

- [ ] **Step 1: Change the base path**

In `src/app/experiments/jsonFile.ts` replace

```ts
  const file = path.join(process.cwd(), "src", "app", "experiments", name);
```

with

```ts
  const file = path.join(process.cwd(), "src", name);
```

and change the doc comment's "stored under the experiments directory (`name` is relative to it, e.g. "logo/saved.json")" to "stored under `src/` (`name` is relative to it, e.g. "components/header/presets.json" or "app/experiments/logo/saved.json")".

- [ ] **Step 2: Update each route's argument**

| Route file | New argument |
| --- | --- |
| `(prototypes)/header/presets/route.dev.ts` | `"components/header/presets.json"` |
| `(prototypes)/header/hues/route.dev.ts` | `"components/header/hues.json"` |
| `(prototypes)/projects/presets/route.dev.ts` | `"components/projects/presets.json"` |
| `(prototypes)/reveal/presets/route.dev.ts` | `"components/reveal/presets.json"` |
| `logo/saved/route.dev.ts` | `"app/experiments/logo/saved.json"` |
| `logo/favorites/route.dev.ts` | `"app/experiments/logo/favorites.json"` |

- [ ] **Step 3: Check every route reads its file**

Start the dev server (`yarn cli start`, in the background) and wait until it answers, then:

```bash
for r in header/presets header/hues projects/presets reveal/presets logo/saved logo/favorites; do
  printf '%s: ' "$r"; curl -s "http://localhost:3000/experiments/$r" | head -c 80; echo
done
```

Expected: each line starts with `[` and shows the first preset's JSON (not `[]`, which would mean the file wasn't found and the handler fell back to an empty list). Stop the dev server afterwards.

- [ ] **Step 4: Lint and commit**

```bash
yarn cli lint
git add -A src
git commit -m "refactor(experiments): store presets beside the components that read them

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 5: Make `src/app/page.tsx` the homepage

**Files:**
- Modify: `src/app/page.tsx` (replace its contents), `src/app/layout.tsx`
- Create: `src/app/globals.scss`
- Modify: `src/app/experiments/(prototypes)/prototypes.scss` (delete), `src/app/experiments/(prototypes)/layout.dev.tsx`, `src/app/experiments/page.dev.tsx`
- Delete: `src/app/experiments/homepage/` (what remains: `page.dev.tsx`, `homepage.scss`, `AUDIT.md`)
- Move: `src/app/experiments/homepage/AUDIT.md` → `docs/performance-audit.md`

**Interfaces:**
- Consumes: `@/components/homepage/*`, `@/components/header/*`, `@/components/projects/ProjectList`, `@/components/about/About`, `@/components/background-gradient`.

- [ ] **Step 1: Write the new `src/app/page.tsx`**

Replace the whole file with the homepage experiment's page, retargeted:

```tsx
import { visibleProjects } from "@/app/projects";
import { About } from "@/components/about/About";
import { BackgroundGradient } from "@/components/background-gradient";
import { layoutTagline } from "@/components/header/calSansLayout";
import { layoutRules, presetSettings } from "@/components/header/headerLayout";
import {
  DEFAULT_LOGO,
  LOGO_IDS,
  LogoChoice,
  LogoSprite,
} from "@/components/header/LogoChoice";
import { PRESETS } from "@/components/header/presets";
import headerStyles from "@/components/header/header.module.scss";
import { HUE_ATTRIBUTE, HUE_OFFSETS, PRESET_ATTRIBUTE } from "@/components/homepage/choices";
import { HomepageDrawing } from "@/components/homepage/HomepageDrawing";
import { HomepageHeader } from "@/components/homepage/HomepageHeader";
import { HomepageProjects } from "@/components/homepage/HomepageProjects";
import { HomepageSettings } from "@/components/homepage/HomepageSettings";
import { HueStyles } from "@/components/homepage/HueStyles";
import { ProjectColors } from "@/components/homepage/ProjectColors";
import { RandomChoiceScript } from "@/components/homepage/RandomChoices";
import styles from "@/components/homepage/homepage.module.scss";
import { ProjectList } from "@/components/projects/ProjectList";

// Next replaces NODE_ENV with a literal at build time, so the production
// build drops the settings panel and its code.
const showSettings = process.env.NODE_ENV === "development";

// The homepage. Each load picks a saved logo, a header preset for the logo's
// and tagline's motion, and a starting hue for the background, at random;
// without JavaScript, the default logo, the first preset and the first hue.
// The projects move with the first projects preset, or in development, the
// one the settings panel chooses.
export default function Home() {
  const presets = PRESETS.map(presetSettings);

  return (
    // The script sets these attributes before React hydrates this element,
    // and the page's styles and components follow them: `data-logo` names
    // the logo every LogoChoice in the page shows, the preset attribute
    // the header's layout and motion, and the hue offset the gradient's
    // colors, the drawings', and `ProjectColors`'.
    <div
      data-logo={DEFAULT_LOGO}
      {...{
        [PRESET_ATTRIBUTE]: "0",
        [HUE_ATTRIBUTE]: String(HUE_OFFSETS[0]),
      }}
      suppressHydrationWarning
    >
      <RandomChoiceScript
        choices={{
          "data-logo": LOGO_IDS,
          [PRESET_ATTRIBUTE]: presets.map((_, i) => String(i)),
          [HUE_ATTRIBUTE]: HUE_OFFSETS.map(String),
        }}
      />
      <style>{layoutRules(presets, PRESET_ATTRIBUTE)}</style>
      <HueStyles count={visibleProjects.length} />
      <LogoSprite />
      <HomepageHeader
        presets={presets}
        href="/"
        restingLogo={
          <LogoChoice className={headerStyles.heroLogo} title="Soul Fresh" />
        }
        cornerLogo={<LogoChoice />}
        taglineLayout={layoutTagline()}
        background={
          <>
            <BackgroundGradient
              count={visibleProjects.length}
              style={{ background: "var(--page-gradient)" }}
            />
            <HomepageDrawing />
            <ProjectColors count={visibleProjects.length} />
          </>
        }
      >
        <HomepageProjects>
          <ProjectList />
        </HomepageProjects>
        <div className={styles.about}>
          <About color="var(--page-about-color)" />
        </div>
      </HomepageHeader>
      {showSettings && <HomepageSettings />}
    </div>
  );
}
```

Compare it against `src/app/experiments/homepage/page.dev.tsx` before deleting that file: the only intended differences are the import paths, `href="/"`, the component name `Home`, the comment, and the dropped `import "./homepage.scss"`. If the experiment's page gained anything since this plan was written, carry it over.

- [ ] **Step 2: Add `src/app/globals.scss` and load it from the layout**

Create `src/app/globals.scss`:

```scss
// The browser's default body margin would leave a gap around the page, so
// the background gradient couldn't run to the window's edges.
body {
  margin: 0;
}
```

Edit `src/app/layout.tsx`: add `import "./globals.scss";` after the `next/font/google` import. Leave the fonts and the Font Awesome link alone for now (Tasks 6 and 7 remove them).

- [ ] **Step 3: Drop the prototypes' duplicate body rule**

Delete `src/app/experiments/(prototypes)/prototypes.scss` (`git rm`). In `src/app/experiments/(prototypes)/layout.dev.tsx` remove `import "./prototypes.scss";` and the three comment lines above it that describe it ("Global, so it reaches the body..." through "...so it never reaches the homepage."). Keep the `styles` import and the component as they are; update its doc comment to "Shared page setup for the prototypes: the back link in the same corner on every one. The body margin is removed globally in `src/app/globals.scss`."

- [ ] **Step 4: Remove the homepage experiment**

```bash
git mv src/app/experiments/homepage/AUDIT.md docs/performance-audit.md
git rm -r src/app/experiments/homepage
```

In `src/app/experiments/page.dev.tsx` delete the line `{ slug: "homepage", name: "Homepage" },`.

Check for stragglers:

```bash
grep -rn "experiments/homepage\|homepage.scss" src docs CLAUDE.md README.md
```

Expected: nothing except, possibly, `docs/performance-audit.md` mentioning its old path in prose (leave it) and `CLAUDE.md` (updated in Task 8).

- [ ] **Step 5: Lint, build, serve**

Stop the dev server if running.

```bash
yarn cli lint
yarn cli build
```

Expected: clean. Then `ls dist/` shows `index.html` and no `experiments/` folder.

```bash
grep -rl "Projects preset" dist; grep -rl "experiments" dist
```

Expected: both print nothing. "Projects preset" is the homepage panel's label; its absence shows the `NODE_ENV` gate dropped `HomepageSettings` from the production build. (The panel's Sass itself does reach production through `NoJsToggle.tsx`, whose `useEnhanced` hook the header uses, so don't grep for its class names.)

- [ ] **Step 6: Check the page in a browser**

Run `yarn cli serve` in the background (it serves `dist/`), then with the Chrome DevTools MCP tools open `http://localhost:3000/` (check the port `serve` prints) and:

- Take a screenshot: the logo, tagline, projects and about section render.
- Scroll to the bottom: the about section shows with the "Hello" heading.
- List console messages: no errors.

Then stop `serve`, start `yarn cli start` and open `http://localhost:3000/`: the settings panel shows at the top right (window at least 1300px wide) with the No JS toggle and the Projects preset select. Stop the dev server.

- [ ] **Step 7: Commit**

```bash
git add -A src docs
git commit -m "feat: make the new homepage the homepage

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 6: Delete the legacy homepage, its components and its dependencies

**Files:**
- Delete: `src/app/init.ts`, `src/app/page.scss`, `src/app/HomeBackground.tsx`, `src/app/home-background.module.scss`
- Delete: `src/components/audio-player/`, `background-colors/`, `color-boxes/`, `contact/`, `experience/`, `logo/`, `menu/`, `video-player/`, `years/`, the legacy files inside `header/` and `projects/` (Step 1), `browser-detect.js`, `element-creator.js`, `jquery.ts`, `selectors.js`, `size-animation.js`, `index.ts`, `dimensions/dimensions.js`
- Modify: `src/components/dimensions/index.ts`, `src/app/layout.tsx` (Font Awesome link), `package.json` + `yarn.lock` via `yarn remove`

**Important:** after Task 1, `src/components/header/` and `src/components/projects/` are mixed: the legacy folders of the same name still hold their jQuery files next to the moved React files. Delete only the legacy files inside them, never the folders. `src/components/logo/` is entirely legacy (the new logo code is `src/logos/`).

- [ ] **Step 1: Confirm the legacy files in the shared-name folders**

```bash
git ls-files src/components/header src/components/projects src/components/logo | grep -v "\.tsx$\|\.ts$\|\.module\.scss$\|\.json$"
```

Expected, exactly (these are the legacy files; everything else in those folders arrived in Task 1):

```
src/components/header/header.scss
src/components/logo/index.ts
src/components/logo/logo.js
src/components/projects/Preview.jsx
src/components/projects/Project.jsx
src/components/projects/index.ts
src/components/projects/project.scss
src/components/projects/projects-interactivity.js
```

Note `src/components/logo/index.ts` is legacy even though it is `.ts`: it only re-exports `logo.js`. Nothing outside the legacy code imports any of these:

```bash
grep -rn "components/header\"\|components/projects\"\|components/logo\"\|components\"" src --include='*.ts' --include='*.tsx'
```

Expected: only `src/app/init.ts`, which Step 2 deletes (the old `page.tsx` was replaced in Task 5).

- [ ] **Step 2: Delete**

```bash
git rm src/app/init.ts src/app/page.scss src/app/HomeBackground.tsx src/app/home-background.module.scss
git rm -r src/components/audio-player src/components/background-colors src/components/color-boxes src/components/contact src/components/experience src/components/menu src/components/video-player src/components/years src/components/logo
git rm src/components/browser-detect.js src/components/element-creator.js src/components/jquery.ts src/components/selectors.js src/components/size-animation.js src/components/index.ts src/components/dimensions/dimensions.js
```

```bash
git rm src/components/header/header.scss src/components/projects/Preview.jsx src/components/projects/Project.jsx src/components/projects/index.ts src/components/projects/project.scss src/components/projects/projects-interactivity.js
```

Edit `src/components/dimensions/index.ts` to contain only:

```ts
export * from "./use-scroll-percent";
```

- [ ] **Step 3: Remove the Font Awesome link**

In `src/app/layout.tsx` delete the `<link rel="stylesheet" href="https://use.fontawesome.com/..." ... />` element (five lines). Nothing remaining uses `fa-` classes:

```bash
grep -rn "fa-\|fontawesome" src --include='*.tsx' --include='*.ts' --include='*.scss' | grep -v "^src/app/data.ts"
```

Expected: nothing (`data.ts` has commented-out icon names only).

- [ ] **Step 4: Remove the dependencies**

```bash
yarn remove jquery lodash eventemitter3 @types/jquery @types/lodash
grep -rn "from \"jquery\|from \"lodash\|from \"eventemitter3\|jquery/factory" src scripts
```

Expected: `yarn remove` succeeds and the grep prints nothing.

- [ ] **Step 5: Lint and build**

```bash
yarn cli lint
yarn cli build
grep -rl "jquery\|eventemitter3\|fontawesome" dist | head
```

Expected: clean, and the grep prints nothing.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: remove the jQuery homepage and its dependencies

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 7: Drop Raleway, collapse the font variables, prune unused Sass

**Files:**
- Modify: `src/app/layout.tsx`, `src/style/_variables.scss`, every `.scss` using `$f-fat` or `$f-thin`
- Delete: `src/style/_utils.scss`, `src/style/_theme.scss`

- [ ] **Step 1: Load Quicksand only**

In `src/app/layout.tsx` change the font import to `import { Quicksand } from "next/font/google";`, delete the `raleway` constant, and set `<body className={quicksand.variable}>`.

- [ ] **Step 2: One body font variable**

In `src/style/_variables.scss` replace the first block (the three `$f-*` font families and the commented-out alternatives, lines 1–9) with:

```scss
// The page's one typeface. Loaded by `src/app/layout.tsx` with next/font.
$f-body: var(--font-quicksand), "Helvetica", sans-serif;
```

Then rewrite every remaining use of the dropped variables:

```bash
grep -rln '\$f-fat\|\$f-thin' src --include='*.scss' | xargs sed -i '' 's/\$f-fat/$f-body/g; s/\$f-thin/$f-body/g'
grep -rn '\$f-fat\|\$f-thin\|font-raleway' src
```

Expected: the final grep prints nothing. Today the uses are `src/components/about/about.module.scss` (`$f-fat` on `.about > .hello`, `$f-thin` on the email tooltip) and `src/components/project/project.module.scss` (`$f-thin` on `.projectDetails`).

- [ ] **Step 3: Prune unused variables**

Delete these from `_variables.scss`, which nothing left uses: `$f-normal`, `$f-xl`, `$f-xxl`, `$s-xxl`, `$t-xs`, `$t-m`, `$t-l`, `$z-menu`, `$z-video-overlay`, `$hover-state-opacity`, `$left-colors-width`, `$left-colors-years-width`. Keep `$f-light`, `$f-bold`, `$f-s`, `$f-m`, `$f-l`, `$f-ll`, `$f-xxxl`, `$s-s`, `$s-m`, `$s-l`, `$s-xl`, `$ease-out`, `$t-s`, `$panel-breakpoint`, `$text-box-shadow`, `$label-color-shade`, `$window-layer-gap` and the `px()` function, which are used. Verify each deletion first and the keeps afterwards with:

```bash
node -e '
const fs=require("fs"),path=require("path");const files=[];
(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())w(p);else if(/\.(scss|tsx?)$/.test(e.name)&&p!=="src/style/_variables.scss")files.push(p)}})("src");
const text=files.map(f=>fs.readFileSync(f,"utf8")).join("\n");
for(const v of new Set([...fs.readFileSync("src/style/_variables.scss","utf8").matchAll(/^\$([a-zA-Z-]+)/gm)].map(m=>m[1]))){const n=(text.match(new RegExp("\\$"+v+"(?![a-zA-Z-])","g"))||[]).length;console.log(n?"USED  ":"unused",v,n)}'
```

Expected after pruning: every line says `USED`.

- [ ] **Step 4: Delete the unused partials**

```bash
grep -rn "@use 'utils'\|@use 'theme'\|@use \"utils\"\|@use \"theme\"\|media-breakpoint-up" src
```

Expected: nothing. Then `git rm src/style/_utils.scss src/style/_theme.scss`.

- [ ] **Step 5: Lint, clear the Sass cache, build**

```bash
rm -rf dist/dev
yarn cli lint
yarn cli build
grep -rl "Raleway\|raleway" dist | head
```

Expected: clean, and the grep prints nothing.

- [ ] **Step 6: Look at the about section**

`yarn cli serve` in the background, open the site with the Chrome DevTools tools, scroll to the about section and take a screenshot: the bio and the "Hello" heading render in Quicksand (rounded sans, like the project details). Stop `serve`.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore(style): drop Raleway and the unused Sass

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 8: Update CLAUDE.md and the project memory

**Files:**
- Modify: `CLAUDE.md` (the "Experiments and the new homepage" section, and the Fonts section's mention of the logo experiment stays)
- Modify: `/Users/marcwren/.claude/projects/-Users-marcwren-Development-atom-dance-soul-fresh-v3/memory/homepage-conversion-status.md` and its line in `MEMORY.md` in the same folder

- [ ] **Step 1: Rewrite the CLAUDE.md section**

Replace the heading `## Experiments and the new homepage` and its first paragraph (through "...(see `docs/superpowers/specs/`):") with:

```markdown
## Experiments and the homepage

The homepage is `src/app/page.tsx`, composed from `src/components`: feature
folders (`header`, `projects`, `project`, `about`, `reveal`, `homepage`),
the shared motion maths (`motion`), the background drawing and gradient,
and the dev-only settings panel pieces (`panel`). Production code never
imports from `src/app/experiments`, which holds the prototype pages
(`*Prototype.tsx`, `page.dev.tsx`), their settings panels and preset
editors, and the dev-only route handlers. Every experiment, and the
homepage, must follow these rules:
```

Then in the bullets:

- "The settings panel is dev-only" bullet: change `src/app/experiments/Panel.tsx` to `src/components/panel/Panel.tsx`. Add: "The homepage renders `HomepageSettings` behind a `NODE_ENV` check, so the production build drops it."
- "Presets are for settings chosen at runtime" bullet: change `(usePresets/PresetControls in src/app/experiments/, stored through a dev-only route into the prototype's presets.json)` to `(usePresets/PresetControls in src/app/experiments/, stored through a dev-only route into the presets.json beside the components that read it, e.g. src/components/header/presets.json)`.

Also add to the Gotchas list: "`src/app/globals.scss` removes the body margin for every page; prototypes rely on it too."

- [ ] **Step 2: Update the memory**

Edit the memory file's frontmatter `description` to: "The jQuery-to-React homepage conversion finished 2026-12-04 on feat/new-homepage: page.tsx is the new homepage, building blocks live in src/components, legacy code and jquery/lodash/eventemitter3 removed, Raleway dropped. Earlier history below." Prepend a paragraph to the body:

```
Done 2026-12-04 (branch `feat/new-homepage`, not yet pushed): the migration
in `docs/superpowers/specs/2026-12-04-homepage-migration-design.md`.
`src/app/page.tsx` is the homepage; `src/components/{homepage,header,
projects,project,about,reveal,motion,panel}` hold what ships; experiments
keep prototype pages, panels, preset editors and dev routes (presets JSON
now lives beside the components, routes write there). Legacy jQuery code,
Font Awesome, Raleway, jquery/lodash/eventemitter3 removed. The
performance audit moved to `docs/performance-audit.md`. Everything below is
history of how it got here.
```

Update its line in `MEMORY.md` to: `- [Homepage conversion status](homepage-conversion-status.md) — migration done 2026-12-04 on feat/new-homepage (unpushed); PR #85 perf open; audit doc at docs/performance-audit.md`.

- [ ] **Step 3: Commit (repo only)**

```bash
git add CLAUDE.md
git commit -m "docs: describe the homepage's layout after the migration

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 9: Final verification

No code changes expected. Fix anything found, with a `fix:` commit.

- [ ] **Step 1: Clean lint and build**

```bash
yarn cli lint && yarn cli build
```

- [ ] **Step 2: Production output checks**

```bash
grep -rl "experiments\|Projects preset\|jquery\|eventemitter3\|fontawesome\|Raleway" dist | head
ls dist
```

Expected: the grep prints nothing; `dist` has `index.html`, `_next/`, `404.html`, favicons and `poster-frames`, no `experiments`.

- [ ] **Step 3: Homepage with and without JavaScript**

Start the dev server. With the Chrome DevTools tools:

1. Open `http://localhost:3000/?js=off` (the page's own No JS switch, same as the panel's toggle). Screenshot: logo, tagline, every project with its poster, title and details, and the about section are all present and laid out.
2. Open `http://localhost:3000/`. The header animates the logo into the corner on scroll; the panel shows at the top right at a window width of 1400px; choose a different Projects preset in the panel and confirm the page reloads with it; toggle No JS and back.
3. Console: no errors on either load.

- [ ] **Step 4: Every experiment**

Open each of `/experiments`, `/experiments/logo`, `/experiments/stretch`, `/experiments/reveal`, `/experiments/morph`, `/experiments/details`, `/experiments/header`, `/experiments/projects`, `/experiments/about`, `/experiments/ios-toolbar-clipping`. Each renders, and header, reveal, projects and details show their settings panels. No console errors.

- [ ] **Step 5: Preset round trip**

On `/experiments/header`, change one slider and save a preset named `migration-check`. Confirm:

```bash
git diff --stat src/components/header/presets.json
```

shows the file changed, then restore it with `git checkout src/components/header/presets.json`. Reload the header prototype: the test preset is gone.

- [ ] **Step 6: Report**

Stop the dev server. Summarise: commits made (`git log --oneline main..HEAD`), what was verified, anything left open. Do not push.
