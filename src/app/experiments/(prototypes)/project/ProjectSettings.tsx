"use client";

import React from "react";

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
}

const SettingsContext = React.createContext<Settings | null>(null);

/**
 * The settings every `Project` in `children` moves with: the first intro
 * and reveal presets, the default spring and blended titles, until changed
 * in the settings panel this renders, which also has No JS to show the
 * page as it is without JavaScript. One per page, around its projects.
 */
export function ProjectSettings({ children }: { children: React.ReactNode }) {
  const [preset, setPreset] = React.useState(INTRO_PRESETS[0]);
  const [revealPreset, setRevealPreset] = React.useState(REVEAL_PRESETS[0]);
  const [spring, setSpring] = React.useState(DEFAULT_SPRING);
  const [titleBlend, setTitleBlend] = React.useState(true);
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
    }),
    [preset, revealPreset, spring, titleBlend],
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
