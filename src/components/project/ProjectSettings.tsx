"use client";

import React from "react";

import { EasingSelect } from "@/components/panel/EasingSelect";
import type { EasingName } from "@/components/motion/easings";
import { useFavorites } from "../../app/experiments/logo/useFavorites";
import { NoJsToggle, useEnhanced } from "@/components/panel/NoJsToggle";
import { Panel } from "@/components/panel/Panel";
import panelStyles from "@/components/panel/panel.module.scss";
import { PanelSection } from "@/components/panel/PanelSection";
import { PresetControls } from "../../app/experiments/PresetControls";
import { Range } from "@/components/panel/Range";
import { TaglineMotionControls } from "@/components/header/Tagline";
import type { RiseSettings } from "@/components/header/taglineMotion";
import { DEFAULT_SETTINGS, type RevealSettings } from "@/components/reveal/settings";

import { PRESETS as REVEAL_PRESETS } from "./presets";
import { DEFAULT_SPRING, type SpringSettings } from "./ScrollSpring";

/** The blend modes to try for the projects' years, the first by default. */
const YEARS_BLENDS = [
  "overlay",
  "soft-light",
  "normal",
  "multiply",
  "darken",
  "color-burn",
  "luminosity",
] as const;

type YearsBlend = (typeof YEARS_BLENDS)[number];

/** How the projects' years look and move (see `ProjectYears`). */
export interface YearsSettings {
  /** Their Google font's family. */
  font: string;
  /** How far they move for each pixel the page scrolls. */
  rate: number;
  /** How they blend with what's behind them. */
  blend: YearsBlend;
  /** How opaque they are, 0 to 1. */
  opacity: number;
  /** Their size while not focused, times the size that fits them all. */
  outScale: number;
  /** How wide the focused year grows, as a percentage of the window's. */
  width: number;
  /** How the focused year grows and shrinks, and the others part. */
  easing: EasingName;
  /** How long the focused year takes to grow or shrink, in seconds. */
  duration: number;
}

/**
 * How the titles rise, unless a preset says otherwise: as the header's
 * "Fast" preset's tagline did when the projects stopped following it.
 */
const DEFAULT_TITLE: RiseSettings = {
  seconds: 0.6,
  pointDuration: 0.77,
  easing: "easeOutExpo",
  progressEasing: "linear",
  motion: {
    split: "letters",
    stagger: 0.25,
    staggerEasing: "easeOutSine",
    reverse: false,
  },
};

const DEFAULT_YEARS: YearsSettings = {
  font: "Cal Sans",
  rate: 0.05,
  blend: YEARS_BLENDS[0],
  opacity: 0.1,
  outScale: 1,
  width: 45,
  easing: "easeInOutExpo",
  duration: 0.7,
};

interface Settings {
  /** How the titles rise. */
  title: RiseSettings;
  /** How the videos move and cast their shadows. */
  reveal: RevealSettings;
  /** The springs the details trail the scroll on. */
  spring: SpringSettings;
  /** Whether the titles blend with what's behind them, or are plain white. */
  titleBlend: boolean;
  /** How the projects' years look and move. */
  years: YearsSettings;
}

/**
 * What a preset of this panel keeps: the name of the reveal preset chosen,
 * so it follows changes to it, and the rest of the panel's settings.
 */
export interface ProjectsSnapshot {
  title: RiseSettings;
  reveal: string | undefined;
  spring: SpringSettings;
  titleBlend: boolean;
  years: YearsSettings;
}

export interface ProjectsPreset extends ProjectsSnapshot {
  name: string;
}

const SettingsContext = React.createContext<Settings | null>(null);

/**
 * The settings every `Project` in `children` moves with: the default title
 * rise, the first reveal preset, the default spring and blended titles,
 * until changed
 * in the settings panel this renders, which also has No JS to show the
 * page as it is without JavaScript. One per page, around its projects.
 * With `years`, the panel also sets how the projects' years look and move.
 * With `presets`, the dev-only route that stores them, the panel saves and
 * loads presets of all its settings, and loads the first on mount.
 */
export function ProjectSettings({
  years: showYears,
  presets,
  children,
}: {
  years?: boolean;
  presets?: string;
  children: React.ReactNode;
}) {
  const [title, setTitle] = React.useState(DEFAULT_TITLE);
  // The reveal preset by name, looked up each render, so changes to it
  // show here as soon as its JSON reloads. Undefined while the reveal
  // prototype has no presets.
  const [revealName, setRevealName] = React.useState<string | undefined>(
    REVEAL_PRESETS[0]?.name,
  );
  const revealPreset = byName(REVEAL_PRESETS, revealName);
  const [spring, setSpring] = React.useState(DEFAULT_SPRING);
  const [titleBlend, setTitleBlend] = React.useState(true);
  const [years, setYears] = React.useState(DEFAULT_YEARS);
  const { jsOff } = useEnhanced();
  const updateSpring = (changes: Partial<SpringSettings>) =>
    setSpring({ ...spring, ...changes });
  const updateYears = (changes: Partial<YearsSettings>) =>
    setYears({ ...years, ...changes });

  const snapshot: ProjectsSnapshot = {
    title,
    reveal: revealPreset?.name,
    spring,
    titleBlend,
    years,
  };
  // Presets saved before a setting existed lack it, so fall back to the
  // defaults.
  const loadSnapshot = (saved: ProjectsSnapshot) => {
    setTitle({ ...DEFAULT_TITLE, ...saved.title });
    setRevealName(saved.reveal);
    setSpring({ ...DEFAULT_SPRING, ...saved.spring });
    setTitleBlend(saved.titleBlend ?? true);
    setYears({ ...DEFAULT_YEARS, ...saved.years });
  };

  return (
    <ProjectSettingsProvider snapshot={snapshot}>
      {children}
      <Panel>
        {presets && (
          <PresetControls
            endpoint={presets}
            settings={snapshot}
            onLoad={loadSnapshot}
          />
        )}
        <NoJsToggle checked={jsOff} />
        <label className={panelStyles.checkbox}>
          <input
            type="checkbox"
            checked={titleBlend}
            onChange={(e) => setTitleBlend(e.target.checked)}
          />
          Title blend
        </label>
        <PresetSelect
          label="Reveal preset"
          presets={REVEAL_PRESETS}
          value={revealPreset?.name}
          onChange={setRevealName}
        />
        <PanelSection title="Title rise">
          <TaglineMotionControls
            settings={title}
            onChange={setTitle}
            legend="Title"
          />
        </PanelSection>
        <PanelSection title="Detail spring" defaultOpen>
          <Range
            label="Stiffness"
            unit="count"
            value={spring.stiffness}
            min={10}
            max={2000}
            step={10}
            onChange={(stiffness) => updateSpring({ stiffness })}
          />
          <Range
            label="Damping"
            unit="times"
            value={spring.dampingRatio}
            min={0.1}
            max={4}
            step={0.05}
            onChange={(dampingRatio) => updateSpring({ dampingRatio })}
          />
        </PanelSection>
        {showYears && (
          <PanelSection title="Years" defaultOpen>
            <FavoriteFontSelect
              value={years.font}
              onChange={(font) => updateYears({ font })}
            />
            <Range
              label="Rate"
              unit="times"
              value={years.rate}
              min={0}
              max={0.3}
              step={0.005}
              onChange={(rate) => updateYears({ rate })}
            />
            <Range
              label="Opacity"
              unit="fraction"
              value={years.opacity}
              min={0}
              max={1}
              step={0.01}
              onChange={(opacity) => updateYears({ opacity })}
            />
            <Range
              label="Out scale"
              unit="times"
              value={years.outScale}
              min={0.2}
              max={4}
              step={0.05}
              onChange={(outScale) => updateYears({ outScale })}
            />
            <Range
              label="Focused width"
              unit="percent"
              value={years.width}
              min={5}
              max={100}
              step={1}
              onChange={(width) => updateYears({ width })}
            />
            <EasingSelect
              label="Easing"
              value={years.easing}
              onChange={(easing) => updateYears({ easing })}
            />
            <Range
              label="Duration"
              unit="seconds"
              value={years.duration}
              min={0}
              max={3}
              step={0.05}
              onChange={(duration) => updateYears({ duration })}
            />
            <label className={panelStyles.field}>
              Blend
              <select
                value={years.blend}
                onChange={(e) =>
                  updateYears({ blend: e.target.value as YearsBlend })
                }
              >
                {YEARS_BLENDS.map((blend) => (
                  <option key={blend} value={blend}>
                    {blend}
                  </option>
                ))}
              </select>
            </label>
          </PanelSection>
        )}
      </Panel>
    </ProjectSettingsProvider>
  );
}

/**
 * The settings every `Project` in `children` moves with, from `snapshot`,
 * with no panel: a projects preset, as the homepage uses one. Presets saved
 * before a setting existed lack it, so it falls back to the default.
 */
export function ProjectSettingsProvider({
  snapshot,
  children,
}: {
  snapshot: ProjectsSnapshot;
  children: React.ReactNode;
}) {
  const revealPreset = byName(REVEAL_PRESETS, snapshot.reveal);
  const { title, spring, titleBlend, years } = snapshot;
  const settings = React.useMemo<Settings>(
    () => ({
      title: { ...DEFAULT_TITLE, ...title },
      // As the reveal prototype does when loading one.
      reveal: {
        ...DEFAULT_SETTINGS,
        ...revealPreset,
        morph: { ...DEFAULT_SETTINGS.morph, ...revealPreset?.morph },
      },
      spring: { ...DEFAULT_SPRING, ...spring },
      titleBlend: titleBlend ?? true,
      years: { ...DEFAULT_YEARS, ...years },
    }),
    [title, revealPreset, spring, titleBlend, years],
  );

  return (
    <SettingsContext.Provider value={settings}>
      {children}
    </SettingsContext.Provider>
  );
}

/** The preset named `name`, or the first if none is. */
function byName<T extends { name: string }>(presets: T[], name?: string) {
  return presets.find((p) => p.name === name) ?? presets[0];
}

/** A picker for one of another prototype's presets, by name. */
function PresetSelect({
  label,
  presets,
  value,
  onChange,
}: {
  label: string;
  presets: { name: string }[];
  value: string | undefined;
  onChange: (name: string) => void;
}) {
  return (
    <label className={panelStyles.field}>
      {label}
      <select
        value={value ?? ""}
        disabled={presets.length === 0}
        onChange={(e) => onChange(e.target.value)}
      >
        {presets.map((p) => (
          <option key={p.name} value={p.name}>
            {p.name}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * A picker for one of the fonts favorited in the logo experiment, in
 * alphabetical order, read from its favorites as they load. The font
 * chosen stays offered even if it isn't, or is no longer, a favorite.
 * Up and down step straight to the previous or next font, wrapping
 * around, instead of opening the native picker (as macOS does).
 */
function FavoriteFontSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (font: string) => void;
}) {
  const { favorites, error } = useFavorites();
  const fonts = [...new Set([value, ...favorites])].sort((a, b) =>
    a.localeCompare(b),
  );
  const onKeyDown = (e: React.KeyboardEvent<HTMLSelectElement>) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step || e.altKey || e.metaKey) return;
    e.preventDefault();
    const index = fonts.indexOf(value);
    onChange(fonts[(index + step + fonts.length) % fonts.length]);
  };
  return (
    <label className={panelStyles.field}>
      Font
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
      >
        {fonts.map((font) => (
          <option key={font} value={font}>
            {font}
          </option>
        ))}
      </select>
      {error && (
        <span className={panelStyles.error} role="alert">
          {error}
        </span>
      )}
    </label>
  );
}

/** The settings of the `ProjectSettings` around the caller. */
export function useProjectSettings() {
  const settings = React.useContext(SettingsContext);
  if (!settings) {
    throw new Error("A Project must be inside ProjectSettings.");
  }
  return settings;
}
