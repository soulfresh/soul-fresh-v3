"use client";

import React from "react";

import { EasingSelect } from "../../EasingSelect";
import type { EasingName } from "../../easings";
import { NoJsToggle, useEnhanced } from "../../NoJsToggle";
import { Panel } from "../../Panel";
import panelStyles from "../../panel.module.scss";
import { PanelSection } from "../../PanelSection";
import { Range } from "../../Range";
import { PRESETS as INTRO_PRESETS } from "../home/presets";
import { DEFAULT_TAGLINE, type TaglineSettings } from "../intro/taglineMotion";
import { DEFAULT_SETTINGS, type RevealSettings } from "../reveal/settings";

import { PRESETS as REVEAL_PRESETS } from "./presets";
import { DEFAULT_SPRING, type SpringSettings } from "./ScrollSpring";

interface Settings {
  /** The intro preset's name, so a title can rise afresh when it changes. */
  introPreset: string | undefined;
  /** How the titles rise. */
  tagline: TaglineSettings;
  /** How the videos move and cast their shadows. */
  reveal: RevealSettings;
  /** The springs the details trail the scroll on. */
  spring: SpringSettings;
  /** Whether the titles blend with what's behind them, or are plain white. */
  titleBlend: boolean;
  /** How far the projects' years move for each pixel the page scrolls. */
  yearsRate: number;
  /** How the projects' years blend with what's behind them. */
  yearsBlend: YearsBlend;
  /** How opaque the projects' years are, 0 to 1. */
  yearsOpacity: number;
  /** How wide the focused year grows, as a percentage of the window's. */
  yearsWidth: number;
  /** How the focused year grows and shrinks, and the others part. */
  yearsEasing: EasingName;
  /** How long the focused year takes to grow or shrink, in seconds. */
  yearsDuration: number;
}

/** How far the projects' years move for each pixel scrolled, by default. */
const DEFAULT_YEARS_RATE = 0.05;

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

const SettingsContext = React.createContext<Settings | null>(null);

/**
 * The settings every `Project` in `children` moves with: the first intro
 * and reveal presets, the default spring and blended titles, until changed
 * in the settings panel this renders, which also has No JS to show the
 * page as it is without JavaScript. One per page, around its projects.
 * With `years`, the panel also sets how fast the projects' years move,
 * how they blend, how opaque they are, and how wide the focused one
 * grows, how and for how long.
 */
export function ProjectSettings({
  years,
  children,
}: {
  years?: boolean;
  children: React.ReactNode;
}) {
  const [preset, setPreset] = React.useState(INTRO_PRESETS[0]);
  const [revealPreset, setRevealPreset] = React.useState(REVEAL_PRESETS[0]);
  const [spring, setSpring] = React.useState(DEFAULT_SPRING);
  const [titleBlend, setTitleBlend] = React.useState(true);
  const [yearsRate, setYearsRate] = React.useState(DEFAULT_YEARS_RATE);
  const [yearsBlend, setYearsBlend] = React.useState<YearsBlend>(
    YEARS_BLENDS[0],
  );
  const [yearsOpacity, setYearsOpacity] = React.useState(0.1);
  const [yearsWidth, setYearsWidth] = React.useState(45);
  const [yearsEasing, setYearsEasing] =
    React.useState<EasingName>("easeInOutExpo");
  const [yearsDuration, setYearsDuration] = React.useState(0.7);
  const { jsOff } = useEnhanced();
  const updateSpring = (changes: Partial<SpringSettings>) =>
    setSpring({ ...spring, ...changes });

  const settings = React.useMemo<Settings>(
    () => ({
      introPreset: preset?.name,
      tagline: { ...DEFAULT_TAGLINE, ...preset?.tagline },
      // Presets saved before a setting existed lack it, so fall back to the
      // defaults, as the reveal prototype does when loading one.
      reveal: {
        ...DEFAULT_SETTINGS,
        ...revealPreset,
        morph: { ...DEFAULT_SETTINGS.morph, ...revealPreset?.morph },
      },
      spring,
      titleBlend,
      yearsRate,
      yearsBlend,
      yearsOpacity,
      yearsWidth,
      yearsEasing,
      yearsDuration,
    }),
    [
      preset,
      revealPreset,
      spring,
      titleBlend,
      yearsRate,
      yearsBlend,
      yearsOpacity,
      yearsWidth,
      yearsEasing,
      yearsDuration,
    ],
  );

  return (
    <SettingsContext.Provider value={settings}>
      {children}
      <Panel>
        <NoJsToggle checked={jsOff} />
        <label className={panelStyles.checkbox}>
          <input
            type="checkbox"
            checked={titleBlend}
            onChange={(e) => setTitleBlend(e.target.checked)}
          />
          Title blend
        </label>
        <label className={panelStyles.field}>
          Intro preset
          <select
            value={preset?.name ?? ""}
            disabled={INTRO_PRESETS.length === 0}
            onChange={(e) =>
              setPreset(
                INTRO_PRESETS.find((p) => p.name === e.target.value) ??
                  INTRO_PRESETS[0],
              )
            }
          >
            {INTRO_PRESETS.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className={panelStyles.field}>
          Reveal preset
          <select
            value={revealPreset?.name ?? ""}
            disabled={REVEAL_PRESETS.length === 0}
            onChange={(e) =>
              setRevealPreset(
                REVEAL_PRESETS.find((p) => p.name === e.target.value) ??
                  REVEAL_PRESETS[0],
              )
            }
          >
            {REVEAL_PRESETS.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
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
        {years && (
          <PanelSection title="Years" defaultOpen>
            <Range
              label="Rate"
              unit="times"
              value={yearsRate}
              min={0}
              max={0.3}
              step={0.005}
              onChange={setYearsRate}
            />
            <Range
              label="Opacity"
              unit="fraction"
              value={yearsOpacity}
              min={0}
              max={1}
              step={0.01}
              onChange={setYearsOpacity}
            />
            <Range
              label="Focused width"
              unit="percent"
              value={yearsWidth}
              min={5}
              max={100}
              step={1}
              onChange={setYearsWidth}
            />
            <EasingSelect
              label="Easing"
              value={yearsEasing}
              onChange={setYearsEasing}
            />
            <Range
              label="Duration"
              unit="seconds"
              value={yearsDuration}
              min={0}
              max={3}
              step={0.05}
              onChange={setYearsDuration}
            />
            <label className={panelStyles.field}>
              Blend
              <select
                value={yearsBlend}
                onChange={(e) => setYearsBlend(e.target.value as YearsBlend)}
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
    </SettingsContext.Provider>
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
