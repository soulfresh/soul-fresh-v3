"use client";

import React from "react";

import type { EasingName } from "@/components/motion/easings";
import type { RiseSettings } from "@/components/header/taglineMotion";
import { DEFAULT_SETTINGS, type RevealSettings } from "@/components/reveal/settings";

import { PRESETS as REVEAL_PRESETS } from "./presets";
import { DEFAULT_SPRING, type SpringSettings } from "./ScrollSpring";

/** The blend modes to try for the projects' years, the first by default. */
export const YEARS_BLENDS = [
  "overlay",
  "soft-light",
  "normal",
  "multiply",
  "darken",
  "color-burn",
  // Lightening twins of the three above, for white years on dark
  // gradients (see `BrightnessPreset`).
  "screen",
  "lighten",
  "color-dodge",
  "luminosity",
] as const;

export type YearsBlend = (typeof YEARS_BLENDS)[number];

/** How the projects' years look and move (see `ProjectYears`). */
export interface YearsSettings {
  /** Their Google font's family. */
  font: string;
  /** How far they move for each pixel the page scrolls. */
  rate: number;
  /**
   * How they blend with what's behind them. Their colour and opacity are
   * the brightness preset's (see `BrightnessPreset`), which can replace
   * this too.
   */
  blend: YearsBlend;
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
export const DEFAULT_TITLE: RiseSettings = {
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

export const DEFAULT_YEARS: YearsSettings = {
  font: "Cal Sans",
  rate: 0.05,
  blend: YEARS_BLENDS[0],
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
 * What a preset of the projects settings panel keeps: the name of the
 * reveal preset chosen, so it follows changes to it, and the rest of the
 * panel's settings.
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
 * The settings every `Project` in `children` moves with, from `snapshot`,
 * with no panel: a projects preset, as the homepage uses one. Presets saved
 * before a setting existed lack it, so it falls back to the default.
 * The panel that edits these settings is `ProjectSettingsPanel` in the
 * projects prototype.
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
export function byName<T extends { name: string }>(presets: T[], name?: string) {
  return presets.find((p) => p.name === name) ?? presets[0];
}

/** The settings of the `ProjectSettingsProvider` around the caller. */
export function useProjectSettings() {
  const settings = React.useContext(SettingsContext);
  if (!settings) {
    throw new Error("A Project must be inside ProjectSettingsProvider.");
  }
  return settings;
}
