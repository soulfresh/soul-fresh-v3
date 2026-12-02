# Experiment Panel and Homepage Principles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every experiment one shared, dev-only settings panel, make the preset plumbing generic with intro as its only consumer, and write the new-homepage principles into `CLAUDE.md`.

**Architecture:** A `Panel` component (`src/app/experiments/Panel.tsx`) owns the fixed top-right shell, header collapse, `avoid` hiding and the shared breakpoint hide. Field layout moves off descendant selectors onto classes (`field`, `checkbox`) that the shared `Range` and `EasingSelect` apply themselves, so the shell can hold the logo picker's own layouts without fighting them. `MorphControls` becomes a plain group of controls; each experiment wraps its controls in `<Panel>`. `useIntroPresets`/`PresetControls` become `usePresets<T>`/`PresetControls<T>` in `src/app/experiments/`.

**Tech Stack:** Next.js 15 App Router (static export, dev-only `*.dev.tsx`), React 19, strict TypeScript, Sass modules with `loadPaths: ["./src/style"]`, Yarn 4.

Spec: `docs/superpowers/specs/2026-12-01-experiment-panel-and-principles-design.md`.

## Global Constraints

- There is no test framework. The check after every task is `yarn cli lint` (tsc then ESLint), which must pass with no errors. Manual checks run in the dev server (`yarn cli start`, port 3000); do not run `yarn cli build` while the dev server runs.
- Every experiment's behaviour is unchanged except as the spec states: stretch, morph and logo gain the breakpoint hide; stretch, morph, reveal and intro gain the header collapse; the logo panel disappears (not collapses) while the saved grid scrolls under it.
- Panel breakpoint: one Sass variable `$panel-breakpoint: 1300px` in `src/style/_variables.scss`; panels hide at `max-width: 1299px`.
- Panel widths: default `16rem`, `wide` `30rem`.
- Only the intro has presets. No other experiment gains load/save.
- Sass modules import variables with `@use 'variables' as *;` (the load path makes `_variables.scss` resolvable by that name).
- Experiment-wide code lives in `src/app/experiments/`; prototype pages live in `src/app/experiments/(prototypes)/<name>/`; the logo experiment is `src/app/experiments/logo/`.
- Commit after each task. Commit messages follow the repo's `type(scope): subject` style and end with `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`.

---

## File map

Create:
- `src/app/experiments/Panel.tsx` — the shell: fixed form, header toggle, `avoid` hiding.
- `src/app/experiments/PanelSection.tsx` — collapsible `<details>` group inside a panel.
- `src/app/experiments/panel.module.scss` — shell, `wide`, `collapsed`, `hidden`, `toggle`, `field`, `checkbox`, `section`, `sectionBody`, `error`.
- `src/app/experiments/usePresets.ts` — generic named-preset persistence over `useJsonFile`.
- `src/app/experiments/PresetControls.tsx` — generic preset picker and Save snapshot.
- `src/app/experiments/(prototypes)/intro/settings.ts` — `IntroSettings`, `IntroPreset` types only.

Modify:
- `src/style/_variables.scss` — add `$panel-breakpoint`.
- `src/app/experiments/Range.tsx`, `EasingSelect.tsx` — apply `styles.field`.
- `src/app/experiments/MorphControls.tsx` — drop shell and `className`.
- `src/app/experiments/(prototypes)/stretch/StretchPrototype.tsx`, `stretch.module.scss`.
- `src/app/experiments/(prototypes)/morph/MorphPrototype.tsx`.
- `src/app/experiments/(prototypes)/reveal/RevealPrototype.tsx`.
- `src/app/experiments/(prototypes)/intro/IntroPrototype.tsx`, `PhaseControls.tsx`, `WordMotion.tsx`, `intro.module.scss`.
- `src/app/experiments/logo/Wordmark.tsx`, `logo.module.scss`.
- `CLAUDE.md`.

Delete:
- `src/app/experiments/morph-controls.module.scss`
- `src/app/experiments/logo/ControlsPanel.tsx`
- `src/app/experiments/(prototypes)/intro/PresetControls.tsx`
- `src/app/experiments/(prototypes)/intro/useIntroPresets.ts`

---

### Task 1: Panel, PanelSection and their styles

**Files:**
- Modify: `src/style/_variables.scss` (append after line 12, `$f-bold: 900;`)
- Create: `src/app/experiments/panel.module.scss`
- Create: `src/app/experiments/Panel.tsx`
- Create: `src/app/experiments/PanelSection.tsx`

**Interfaces:**
- Produces: `Panel({ title?: string; wide?: boolean; avoid?: React.RefObject<HTMLElement | null>; children })`, default export none, named export `Panel`.
- Produces: `PanelSection({ title: string; defaultOpen?: boolean; children })`, named export.
- Produces: `panel.module.scss` classes `panel`, `wide`, `collapsed`, `hidden`, `toggle`, `field`, `checkbox`, `section`, `sectionBody`, `error`, used by later tasks.

- [ ] **Step 1: Add the shared breakpoint**

Append to `src/style/_variables.scss` after `$f-bold: 900;`:

```scss

// Below this the experiments' settings panel is hidden, so a prototype can
// be tried at small sizes without the panel covering it.
$panel-breakpoint: 1300px;
```

- [ ] **Step 2: Write the panel styles**

Create `src/app/experiments/panel.module.scss`:

```scss
@use 'variables' as *;

// The experiments' settings panel, pinned to the top right. Dev-only.
.panel {
  position: fixed;
  top: 1rem;
  right: 1rem;
  // Above fixed stages and logos, which would otherwise take the clicks.
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  width: 16rem;
  // Scrolls if the window is too short for every setting.
  max-height: calc(100vh - 2rem);
  overflow-y: auto;
  padding: 1rem;
  border-radius: 0.5rem;
  background: rgba(255, 255, 255, 0.85);
  font-size: 0.875rem;
  // Takes clicks even on pages that let clicks through their content.
  pointer-events: auto;

  // Hidden on small screens, so the prototype can be tried at those sizes
  // without the panel covering it.
  @media (max-width: #{$panel-breakpoint - 1px}) {
    display: none;
  }
}

// For panels with side-by-side controls, like the logo picker's.
.wide {
  width: 30rem;
}

// Collapsed to just the header.
.collapsed {
  width: auto;
  padding: 0.5rem 0.75rem;
}

// Out of the way while the element it avoids scrolls under it.
.hidden {
  display: none;
}

.toggle {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-weight: bold;
  cursor: pointer;
}

// A labelled control: the label text (with any readout) above the input.
.field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;

  > span {
    display: flex;
    justify-content: space-between;
  }
}

// A checkbox with its label beside it.
.checkbox {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
}

// A collapsible group of settings in the panel.
.section summary {
  font-weight: bold;
  cursor: pointer;
}

.sectionBody {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-top: 0.75rem;
}

// A failed load or save, in the panel.
.error {
  margin: 0;
  color: #b3261e;
}
```

- [ ] **Step 3: Write `Panel`**

Create `src/app/experiments/Panel.tsx`:

```tsx
"use client";

import React from "react";

import styles from "./panel.module.scss";

interface Props {
  /** Header text. */
  title?: string;
  /** 30rem instead of 16rem, for side-by-side controls. */
  wide?: boolean;
  /**
   * Hides the panel while this element scrolls up into the space the
   * expanded panel occupies, and shows it again when it leaves.
   */
  avoid?: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}

/**
 * The experiments' settings panel, fixed to the top right. A header button
 * collapses it to just the header. It is hidden below the shared breakpoint
 * (see panel.module.scss) and, with `avoid`, while that element overlaps it.
 */
export function Panel({ title = "Controls", wide, avoid, children }: Props) {
  const panelRef = React.useRef<HTMLFormElement>(null);
  const [collapsed, setCollapsed] = React.useState(false);
  const [hidden, setHidden] = React.useState(false);
  // The bottom edge of the expanded panel, in viewport px. Measured only
  // while the panel is shown and expanded, so hiding or collapsing it
  // (which ends the overlap) doesn't immediately bring it back.
  const expandedBottom = React.useRef(0);

  React.useEffect(() => {
    if (!avoid) return;
    const check = () => {
      const panel = panelRef.current;
      const other = avoid.current;
      if (!panel) return;
      if (!hidden && !collapsed) {
        expandedBottom.current =
          panel.getBoundingClientRect().top + panel.offsetHeight;
      }
      setHidden(
        other ? other.getBoundingClientRect().top < expandedBottom.current : false,
      );
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    // Any layout change — the avoided element mounting after a fetch, cards
    // being added — shows up as the body changing size.
    const observer = new ResizeObserver(check);
    observer.observe(document.body);
    return () => {
      window.removeEventListener("scroll", check);
      observer.disconnect();
    };
  }, [avoid, collapsed, hidden]);

  const className = [
    styles.panel,
    wide && styles.wide,
    collapsed && styles.collapsed,
    hidden && styles.hidden,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <form
      ref={panelRef}
      className={className}
      onSubmit={(e) => e.preventDefault()}
    >
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={!collapsed}
        onClick={() => setCollapsed((c) => !c)}
      >
        <span>{title}</span>
        <span aria-hidden="true">{collapsed ? "▸" : "▾"}</span>
      </button>
      {!collapsed && children}
    </form>
  );
}
```

- [ ] **Step 4: Write `PanelSection`**

Create `src/app/experiments/PanelSection.tsx`:

```tsx
import React from "react";

import styles from "./panel.module.scss";

interface Props {
  title: string;
  /** Whether the section starts expanded. */
  defaultOpen?: boolean;
  children: React.ReactNode;
}

/** A collapsible group of settings inside a `Panel`. */
export function PanelSection({ title, defaultOpen, children }: Props) {
  return (
    <details className={styles.section} open={defaultOpen}>
      <summary>{title}</summary>
      <div className={styles.sectionBody}>{children}</div>
    </details>
  );
}
```

- [ ] **Step 5: Lint**

Run: `yarn cli lint`
Expected: passes. (Unused-export warnings are not errors; the components are consumed from Task 3 on.)

- [ ] **Step 6: Commit**

```bash
git add src/style/_variables.scss src/app/experiments/panel.module.scss src/app/experiments/Panel.tsx src/app/experiments/PanelSection.tsx
git commit -m "feat(experiments): shared settings panel shell

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 2: `Range` and `EasingSelect` carry their own field layout

**Files:**
- Modify: `src/app/experiments/Range.tsx:36-52`
- Modify: `src/app/experiments/EasingSelect.tsx:9-26`

**Interfaces:**
- Consumes: `panel.module.scss` `.field` from Task 1.
- Produces: no API change. After this, a panel no longer needs descendant `label`/`span` rules for these two controls.

- [ ] **Step 1: `Range` applies `styles.field`**

In `src/app/experiments/Range.tsx`, add the import at the top of the file (it currently has no imports):

```tsx
import styles from "./panel.module.scss";
```

and change the returned `<label>` to `<label className={styles.field}>`. The rest of the component is unchanged.

- [ ] **Step 2: `EasingSelect` applies `styles.field`**

In `src/app/experiments/EasingSelect.tsx`, add after the existing import:

```tsx
import styles from "./panel.module.scss";
```

and change the returned `<label>` to `<label className={styles.field}>`.

- [ ] **Step 3: Lint and look**

Run: `yarn cli lint`
Expected: passes.

With the dev server running, open `http://localhost:3000/experiments/stretch`. The sliders look as before: label and readout on one line, slider below. (The old `.controls label` rules still apply too; they are removed in the migrations.)

- [ ] **Step 4: Commit**

```bash
git add src/app/experiments/Range.tsx src/app/experiments/EasingSelect.tsx
git commit -m "refactor(experiments): range and easing controls own their field layout

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 3: Stretch uses `Panel`

**Files:**
- Modify: `src/app/experiments/(prototypes)/stretch/StretchPrototype.tsx:21-24` (imports), `:165-268` (the form)
- Modify: `src/app/experiments/(prototypes)/stretch/stretch.module.scss:41-70` (delete `.controls`)

**Interfaces:**
- Consumes: `Panel` from Task 1; `panel.module.scss` `.field`, `.checkbox`.

- [ ] **Step 1: Swap the imports**

In `StretchPrototype.tsx`, after `import { Range } from "../../Range";` add:

```tsx
import { Panel } from "../../Panel";
import panelStyles from "../../panel.module.scss";
```

Keep the existing `import styles from "./stretch.module.scss";` (it still styles the stage).

- [ ] **Step 2: Replace the form with `Panel`**

Replace the opening tag

```tsx
      <form className={styles.controls} onSubmit={(e) => e.preventDefault()}>
```

with

```tsx
      <Panel>
```

and the closing `</form>` (just before the final `</>`) with `</Panel>`.

Inside, change the Blend mode label from `<label>` to `<label className={panelStyles.field}>`, and the two checkbox labels from `className={styles.checkbox}` to `className={panelStyles.checkbox}`.

- [ ] **Step 3: Remove the old shell styles**

In `stretch.module.scss`, delete the whole `.controls { … }` block (from the comment-free `.controls {` at line 41 through its closing `}`), including the nested `label`, `.checkbox` and `span` rules. The file ends after `.stretchSvg`.

- [ ] **Step 4: Lint and check**

Run: `yarn cli lint`
Expected: passes, including no "unused class" or unknown `styles.controls` type errors.

In the browser at `/experiments/stretch`:
- The panel is in the top right with a "Controls ▾" header. Clicking it collapses to the header; clicking again restores it.
- Every slider still shows label and readout on one line; checkboxes sit beside their text; the blend mode select sits under its label.
- Narrow the window below 1300px: the panel disappears.

- [ ] **Step 5: Commit**

```bash
git add "src/app/experiments/(prototypes)/stretch/StretchPrototype.tsx" "src/app/experiments/(prototypes)/stretch/stretch.module.scss"
git commit -m "refactor(experiments): stretch uses the shared panel

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 4: `MorphControls` drops its shell; morph and reveal use `Panel`

**Files:**
- Modify: `src/app/experiments/MorphControls.tsx:1-6` (imports), `:63-83` (Props), `:85-100` (signature), `:102-109` and `:182` and `:195` (form, checkbox, closing)
- Modify: `src/app/experiments/(prototypes)/morph/MorphPrototype.tsx:5-10`, `:87-102`
- Modify: `src/app/experiments/(prototypes)/reveal/RevealPrototype.tsx:5-21`, `:231-307`
- Delete: `src/app/experiments/morph-controls.module.scss`

**Interfaces:**
- Consumes: `Panel`, `panel.module.scss` from Task 1.
- Produces: `MorphControls` props lose `className`; it now returns a fragment and must be rendered inside a `<Panel>`.

- [ ] **Step 1: `MorphControls` returns a fragment**

In `src/app/experiments/MorphControls.tsx`:

Replace `import styles from "./morph-controls.module.scss";` with `import styles from "./panel.module.scss";`.

In `interface Props`, delete the two lines:

```tsx
  /** Added to the panel's own class, e.g. to hide it on small screens. */
  className?: string;
```

Change the doc comment and signature:

```tsx
/** The settings controls for a morphing rectangle, for a `Panel`. */
export function MorphControls({
  settings,
  onChange,
  progress,
  onProgressChange,
  seconds,
  onSecondsChange,
  hidePoints,
  hideDirection,
  onRandomize,
  children,
}: Props) {
```

Replace the opening

```tsx
    <form
      className={
        className ? `${styles.controls} ${className}` : styles.controls
      }
      onSubmit={(e) => e.preventDefault()}
    >
```

with `<>`, and the closing `</form>` with `</>`. The `Show points` label keeps `className={styles.checkbox}`, which now resolves to the panel's `.checkbox`.

- [ ] **Step 2: Morph wraps it in `Panel`**

In `MorphPrototype.tsx`, after the `MorphControls` import block add:

```tsx
import { Panel } from "../../Panel";
```

Wrap the `<MorphControls … />` element in the JSX:

```tsx
      <Panel>
        <MorphControls
          settings={settings}
          onChange={setSettings}
          progress={progress}
          onProgressChange={scrub}
          seconds={seconds}
          onSecondsChange={setSeconds}
          // New points and direction, then a run to the other size. At rest
          // the points all sit on the rectangle's edges, so moving them
          // doesn't change the outline before the run starts.
          onRandomize={() => {
            setSettings(randomizeSettings);
            toggle();
          }}
        />
      </Panel>
```

- [ ] **Step 3: Reveal wraps it in `Panel`**

In `RevealPrototype.tsx`:

Replace `import controlStyles from "../../morph-controls.module.scss";` with

```tsx
import { Panel } from "../../Panel";
import panelStyles from "../../panel.module.scss";
```

Replace

```tsx
      <MorphControls
        className={controlStyles.hideWhenNarrow}
        settings={settings}
        onChange={setSettings}
        hidePoints
        hideDirection
      >
```

with

```tsx
      <Panel>
        <MorphControls
          settings={settings}
          onChange={setSettings}
          hidePoints
          hideDirection
        >
```

and the closing `</MorphControls>` with

```tsx
        </MorphControls>
      </Panel>
```

Change the Stretch shadow label's `className={controlStyles.checkbox}` to `className={panelStyles.checkbox}`. Re-indent the children of `MorphControls` by two spaces so Prettier/ESLint is happy (run `yarn cli lint`; if the project's ESLint config auto-fixes formatting, `yarn eslint --fix` the file).

- [ ] **Step 4: Delete the old stylesheet**

```bash
git rm src/app/experiments/morph-controls.module.scss
```

Then confirm nothing imports it:

```bash
grep -rn "morph-controls.module" src
```

Expected: no output.

- [ ] **Step 5: Lint and check**

Run: `yarn cli lint`
Expected: passes.

In the browser:
- `/experiments/morph`: panel in the top right with the Controls header, collapses and restores, Randomize still runs the morph, hidden below 1300px.
- `/experiments/reveal`: same panel, all reveal sliders present and working, "Stretch shadow" checkbox sits beside its text, hidden below 1300px (it was before, via `hideWhenNarrow`).

- [ ] **Step 6: Commit**

```bash
git add src/app/experiments/MorphControls.tsx "src/app/experiments/(prototypes)/morph/MorphPrototype.tsx" "src/app/experiments/(prototypes)/reveal/RevealPrototype.tsx"
git commit -m "refactor(experiments): morph and reveal use the shared panel

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 5: Intro uses `Panel` and `PanelSection`

**Files:**
- Modify: `src/app/experiments/(prototypes)/intro/IntroPrototype.tsx:10-11` (imports), `:304` and the form's closing tag, `:356`, `:364` (checkbox classes)
- Modify: `src/app/experiments/(prototypes)/intro/PhaseControls.tsx:1-10`, `:72-75`, closing tags
- Modify: `src/app/experiments/(prototypes)/intro/WordMotion.tsx` (imports; `:89`, `:115`)
- Modify: `src/app/experiments/(prototypes)/intro/intro.module.scss:62-117` (delete `.controls`, `.phase summary`, `.phaseBody`)

**Interfaces:**
- Consumes: `Panel`, `PanelSection`, `panel.module.scss` from Task 1.
- Produces: `PhaseControls` props unchanged. `intro.module.scss` keeps `.word` and `.error` (`.error` is removed in Task 6).

- [ ] **Step 1: `PhaseControls` uses `PanelSection`**

In `PhaseControls.tsx`, replace `import styles from "./intro.module.scss";` with:

```tsx
import { PanelSection } from "../../PanelSection";
```

(The file no longer needs `styles`.) Replace

```tsx
    <details className={styles.phase} open={defaultOpen}>
      <summary>{title}</summary>
      <div className={styles.phaseBody}>
        {children}
```

with

```tsx
    <PanelSection title={title} defaultOpen={defaultOpen}>
      {children}
```

and the closing

```tsx
      </div>
    </details>
```

with

```tsx
    </PanelSection>
```

Outdent the section body by two spaces.

- [ ] **Step 2: `WordMotionControls` uses the panel field classes**

In `WordMotion.tsx`, add alongside the existing `import styles from "./intro.module.scss";`:

```tsx
import panelStyles from "../../panel.module.scss";
```

Change the Split `<label>` to `<label className={panelStyles.field}>` and the "Stagger from last letter" label from `className={styles.checkbox}` to `className={panelStyles.checkbox}`. The `<fieldset className={styles.word}>` stays.

- [ ] **Step 3: `IntroPrototype` renders a `Panel`**

In `IntroPrototype.tsx`, after `import { Range } from "../../Range";` add:

```tsx
import { Panel } from "../../Panel";
import panelStyles from "../../panel.module.scss";
```

Replace

```tsx
      <form className={styles.controls} onSubmit={(e) => e.preventDefault()}>
```

with `<Panel>` and the matching `</form>` with `</Panel>`. Change both `className={styles.checkbox}` labels (Logo difference blend, Tagline difference blend) to `className={panelStyles.checkbox}`.

- [ ] **Step 4: Remove the old shell styles**

In `intro.module.scss`, delete the `// Settings panel, styled like the stretch experiment's.` comment and the whole `.controls { … }` block, and the `// One phase's settings in the panel, collapsible.` comment with `.phase summary { … }` and `.phaseBody { … }`. Keep `.word` and `.error`.

- [ ] **Step 5: Lint and check**

Run: `yarn cli lint`
Expected: passes. If tsc reports `styles` unused in `PhaseControls.tsx`, remove the import (Step 1 already should have).

In the browser at `/experiments/intro`:
- Panel in the top right with the Controls header; Entrance section open, Corner closed, both toggle.
- Soul/Fresh fieldsets still show a top border and bold legend; the Split select sits under its label; checkboxes sit beside their text.
- Replay works; Save snapshot and Preset select still appear; hidden below 1300px.

- [ ] **Step 6: Commit**

```bash
git add "src/app/experiments/(prototypes)/intro/"
git commit -m "refactor(experiments): intro uses the shared panel

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 6: Generic presets, intro as the only consumer

**Files:**
- Create: `src/app/experiments/usePresets.ts`
- Create: `src/app/experiments/PresetControls.tsx`
- Create: `src/app/experiments/(prototypes)/intro/settings.ts`
- Modify: `src/app/experiments/(prototypes)/intro/IntroPrototype.tsx:20`, `:23`, the `<PresetControls …/>` line
- Modify: `src/app/experiments/(prototypes)/intro/intro.module.scss` (delete `.error`)
- Delete: `src/app/experiments/(prototypes)/intro/PresetControls.tsx`, `src/app/experiments/(prototypes)/intro/useIntroPresets.ts`

**Interfaces:**
- Consumes: `useJsonFile<T>(endpoint, initial, onLoaded?)` from `src/app/experiments/useJsonFile.ts`; `panel.module.scss` `.field`, `.error`.
- Produces: `usePresets<T extends { name: string }>(endpoint: string, onLoaded?: (presets: T[]) => void): { presets: T[]; loaded: boolean; error: string | null; save: (preset: T) => void; retry: () => void }`.
- Produces: `PresetControls<T>({ endpoint: string; settings: T; onLoad: (settings: T) => void })` where `T` is an object type; presets stored as `T & { name: string }`.
- Produces: `IntroSettings`, `IntroPreset` exported from `intro/settings.ts`.

- [ ] **Step 1: Move the intro types**

Create `src/app/experiments/(prototypes)/intro/settings.ts` with the two interfaces moved from `useIntroPresets.ts`, unchanged except for the imports:

```ts
import type { PhaseSettings } from "./PhaseControls";
import type { TaglineSettings } from "./Tagline";

/**
 * Everything the intro's settings panel controls, except the background
 * drawing, whose order is shuffled on every load.
 */
export interface IntroSettings {
  /** The saved logo's id. */
  logo: string;
  entrance: PhaseSettings;
  corner: PhaseSettings;
  /** How far down the page the corner move starts, in CSS px. */
  trigger: number;
  /** The logo's height in the corner, in CSS px. */
  cornerHeight: number;
  /** The logo's distance from the corner, in CSS px. */
  cornerMargin: number;
  tagline: TaglineSettings;
  /** The background gradient's first hue, in degrees. */
  startHue: number;
  /** Draw the logo white with a difference blend. */
  difference: boolean;
}

export interface IntroPreset extends IntroSettings {
  name: string;
}
```

- [ ] **Step 2: Write `usePresets`**

Create `src/app/experiments/usePresets.ts`:

```ts
"use client";

import { useJsonFile } from "./useJsonFile";

/**
 * Named snapshots of an experiment's settings, persisted as a JSON array
 * through one of the dev-only route handlers at `endpoint`. `onLoaded` is
 * called with the stored presets once they arrive.
 */
export function usePresets<T extends { name: string }>(
  endpoint: string,
  onLoaded?: (presets: T[]) => void,
) {
  const {
    value: presets,
    loaded,
    error,
    set,
    retry,
  } = useJsonFile<T[]>(endpoint, [], onLoaded);

  // Saving under an existing name replaces that preset in place.
  const save = (preset: T) =>
    set(
      presets.some((p) => p.name === preset.name)
        ? presets.map((p) => (p.name === preset.name ? preset : p))
        : [...presets, preset],
    );

  return { presets, loaded, error, save, retry };
}
```

- [ ] **Step 3: Write the generic `PresetControls`**

Create `src/app/experiments/PresetControls.tsx`:

```tsx
"use client";

import React from "react";

import { usePresets } from "./usePresets";

import styles from "./panel.module.scss";

interface Props<T extends object> {
  /** The dev-only route that stores the presets, e.g. "/experiments/intro/presets". */
  endpoint: string;
  settings: T;
  onLoad: (settings: T) => void;
}

/**
 * Pick a saved preset to load it, or save the current settings under a name
 * you're prompted for. Saving under an existing name replaces that preset.
 * The first preset loads on mount.
 */
export function PresetControls<T extends object>({
  endpoint,
  settings,
  onLoad,
}: Props<T>) {
  type Preset = T & { name: string };
  // The preset last loaded or saved, offered as the name for the next save.
  const [selected, setSelected] = React.useState("");
  // Start from the first preset, if there is one.
  const { presets, loaded, error, save, retry } = usePresets<Preset>(
    endpoint,
    ([first]) => {
      if (!first) return;
      setSelected(first.name);
      onLoad(first);
    },
  );

  const load = (name: string) => {
    const preset = presets.find((p) => p.name === name);
    if (!preset) return;
    setSelected(name);
    onLoad(preset);
  };

  const saveAs = () => {
    const name = window.prompt("Name this preset", selected)?.trim();
    if (!name) return;
    if (
      name !== selected &&
      presets.some((p) => p.name === name) &&
      !window.confirm(`Replace the preset "${name}"?`)
    ) {
      return;
    }
    save({ ...settings, name });
    setSelected(name);
  };

  return (
    <>
      <label className={styles.field}>
        Preset
        <select
          value={selected}
          disabled={!loaded || presets.length === 0}
          onChange={(e) => load(e.target.value)}
        >
          <option value="" disabled>
            {presets.length === 0 ? "No presets saved" : "Choose a preset…"}
          </option>
          {presets.map((p) => (
            <option key={p.name} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <button type="button" disabled={!loaded} onClick={saveAs}>
        Save snapshot
      </button>
      {error && (
        <p className={styles.error} role="alert">
          {error}{" "}
          <button type="button" onClick={retry}>
            Retry
          </button>
        </p>
      )}
    </>
  );
}
```

Note: the old code wrote `{ name, ...settings }`; `{ ...settings, name }` is equivalent here because `IntroSettings` has no `name` field, and it is what the `Preset` type requires.

- [ ] **Step 4: Point the intro at the shared code**

In `IntroPrototype.tsx`:
- Replace `import { PresetControls } from "./PresetControls";` with `import { PresetControls } from "../../PresetControls";` (place it with the other `../../` imports).
- Replace `import type { IntroSettings } from "./useIntroPresets";` with `import type { IntroSettings } from "./settings";`.
- Change `<PresetControls settings={settings} onLoad={loadPreset} />` to:

```tsx
        <PresetControls
          endpoint="/experiments/intro/presets"
          settings={settings}
          onLoad={loadPreset}
        />
```

`settings` is typed `IntroSettings`, so `T` infers to `IntroSettings` and `onLoad` receives one.

- [ ] **Step 5: Delete the intro-only versions and the `.error` style**

```bash
git rm "src/app/experiments/(prototypes)/intro/PresetControls.tsx" "src/app/experiments/(prototypes)/intro/useIntroPresets.ts"
grep -rn "useIntroPresets\|intro/PresetControls" src
```

Expected: no output from the grep.

In `intro.module.scss`, delete the `// A failed load or save of the presets, in the settings panel.` comment and the `.error { … }` block. `.word` is now the only panel-related rule left there.

- [ ] **Step 6: Lint and check**

Run: `yarn cli lint`
Expected: passes.

In the browser at `/experiments/intro`:
- The first preset loads on mount (the logo and settings match it, the Preset select shows its name).
- Choosing another preset applies it.
- Save snapshot with a new name appends to `src/app/experiments/(prototypes)/intro/presets.json` (check `git diff` shows the new entry). Then revert that file: `git checkout -- "src/app/experiments/(prototypes)/intro/presets.json"`.

- [ ] **Step 7: Commit**

```bash
git add src/app/experiments/usePresets.ts src/app/experiments/PresetControls.tsx "src/app/experiments/(prototypes)/intro/"
git commit -m "refactor(experiments): generic preset load and save

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 7: Logo uses `Panel`

**Files:**
- Modify: `src/app/experiments/logo/Wordmark.tsx:12`, `:160`, `:218`
- Modify: `src/app/experiments/logo/logo.module.scss:30-60` (delete `.controls`, `.collapsed`, `.toggle`)
- Delete: `src/app/experiments/logo/ControlsPanel.tsx`

**Interfaces:**
- Consumes: `Panel` with `wide` and `avoid` from Task 1.

- [ ] **Step 1: Swap the component**

In `Wordmark.tsx`, replace `import { ControlsPanel } from "./ControlsPanel";` with `import { Panel } from "../Panel";` (keep imports sorted: it goes before the `./catalog` import block, since `../` sorts before `./` under the repo's import ordering; if ESLint complains, follow its suggested position).

Replace `<ControlsPanel avoid={savedRef}>` with `<Panel wide avoid={savedRef}>` and `</ControlsPanel>` with `</Panel>`.

- [ ] **Step 2: Remove the old panel**

```bash
git rm src/app/experiments/logo/ControlsPanel.tsx
```

In `logo.module.scss`, delete the `.controls { … }`, `.collapsed { … }` and `.toggle { … }` blocks (lines 30 to 60). Keep `.pickers`, `.picker`, `.field`, `.fontRow`, `.heart`, `.slider`, `.actions`, `.action`.

- [ ] **Step 3: Lint and check**

Run: `yarn cli lint`
Expected: passes.

In the browser at `/experiments/logo`:
- The panel is 30rem wide in the top right with a Controls header; the two word pickers sit side by side; the Gap and Y offset sliders are rows (label, slider, readout) as before.
- Header click collapses and restores it.
- Scroll down until the saved grid reaches the panel's bottom edge: the panel disappears entirely. Scroll back up: it returns. Collapse it, scroll down and back: it returns collapsed.
- Narrow below 1300px: hidden.
- Save still writes a combo and the toasts still appear on an error (stop the dev server briefly to see one, or skip).

- [ ] **Step 4: Commit**

```bash
git add src/app/experiments/logo/Wordmark.tsx src/app/experiments/logo/logo.module.scss
git commit -m "refactor(experiments): logo picker uses the shared panel

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 8: Principles in `CLAUDE.md`

**Files:**
- Modify: `CLAUDE.md:30-31` (the "render null until mounted" gotcha), and insert a new section before `## Working here`

- [ ] **Step 1: Narrow the gotcha**

Replace

```markdown
- Components using randomness or browser APIs render `null` until mounted, to
  avoid hydration mismatches.
```

with

```markdown
- Purely decorative, random output (the background drawings) renders `null`
  until mounted, to avoid hydration mismatches. Page content never does; see
  "Experiments and the new homepage".
```

- [ ] **Step 2: Add the principles section**

Insert before `## Working here`:

```markdown
## Experiments and the new homepage

The intro and reveal prototypes under `src/app/experiments/(prototypes)/`
will become the homepage, replacing the jQuery code in `src/app/init.ts` and
`src/components/*-interactivity.js`. Every experiment, and the homepage,
follows these rules:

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
  `Panel` (`src/app/experiments/Panel.tsx`, with `PanelSection` for groups
  and `panel.module.scss`'s `field`/`checkbox` classes for controls). It is
  hidden below `$panel-breakpoint`.
- **Presets are for settings chosen at runtime.** Only the intro has them
  (`usePresets`/`PresetControls` in `src/app/experiments/`, stored through a
  dev-only route). Other experiments keep settled values as an exported
  constant.
```

- [ ] **Step 3: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: principles for the experiments and the new homepage

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 9: Final verification

**Files:** none modified unless a check fails.

- [ ] **Step 1: Lint**

Run: `yarn cli lint`
Expected: passes.

- [ ] **Step 2: No stray shells**

```bash
grep -rn "position: fixed" src/app/experiments --include='*.scss'
grep -rn "hideWhenNarrow\|morph-controls\|ControlsPanel\|useIntroPresets" src
grep -rn "1299px\|1300px" src
```

Expected: the first lists only `panel.module.scss` plus non-panel fixed elements (`morph.module.scss` `.morph`, `stretch.module.scss` `.stage`, `intro.module.scss` `.logo`, `logo.module.scss` `.toasts`, `full-window-drawing.module.scss`, `points-overlay.module.scss` if fixed). The second prints nothing. The third prints only `src/style/_variables.scss`.

- [ ] **Step 3: Walk the manual checklist**

With the dev server running, visit each of `/experiments/logo`, `/experiments/intro`, `/experiments/reveal`, `/experiments/stretch`, `/experiments/morph` and confirm: one panel top right, collapses from its header, disappears below 1300px. On logo, the panel disappears as the saved grid scrolls under it and returns in its previous state. On intro, the first preset loads on mount.

- [ ] **Step 4: Report**

No commit. Report the branch state and the result of each check; anything that failed is fixed in the task that owns the file, then re-run this task.
