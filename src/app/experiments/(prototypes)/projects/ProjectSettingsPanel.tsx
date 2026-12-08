"use client";

import React from "react";

import { TaglineMotionControls } from "@/components/header/Tagline";
import { BRIGHTNESS_PRESETS } from "@/components/header/brightness";
import {
  DEFAULT_YEARS_OPACITY,
  type YearsColor,
} from "@/components/header/settings";
import {
  BRIGHTNESS_PARAM,
  pickColouring,
  useColouring,
  type Colouring,
} from "@/components/panel/BrightnessPresetSelect";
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

/**
 * The settings every `Project` in `children` moves with: the default title
 * rise, the first reveal preset, the default spring and blended titles,
 * until changed
 * in the settings panel this renders, which also has No JS to show the
 * page as it is without JavaScript. One per page, around its projects.
 * With `years`, the panel also sets how the projects' years look and move,
 * and with `brightness` too, for a page with the `BackgroundGradient`,
 * loads and saves the brightness presets (`useColouring`), with the
 * years' colour, blend and opacity they keep, keeping the choice in the
 * URL. The years' blend is then the brightness preset's, over the
 * projects preset's, which the panel no longer edits.
 * With `presets`, the dev-only route that stores them, the panel saves and
 * loads presets of all its settings, and loads the first on mount.
 */
export function ProjectSettings({
  years: showYears,
  brightness,
  presets,
  children,
}: {
  years?: boolean;
  brightness?: boolean;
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
  // The brightness preset's settings, the first's until one loads.
  const [colouring, setColouring] = React.useState<Colouring>(() =>
    pickColouring(BRIGHTNESS_PRESETS[0]),
  );
  useColouring(brightness ? colouring : undefined);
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
            {brightness && (
              <>
                <PresetControls
                  endpoint="/experiments/header/brightness"
                  label="Brightness preset"
                  param={BRIGHTNESS_PARAM}
                  settings={colouring}
                  onLoad={(preset) => setColouring(pickColouring(preset))}
                />
                <label className={panelStyles.checkbox}>
                  <input
                    type="checkbox"
                    checked={colouring.yearsColor === "white"}
                    onChange={(e) =>
                      setColouring((c) => ({
                        ...c,
                        yearsColor: (e.target.checked
                          ? "white"
                          : "black") satisfies YearsColor,
                      }))
                    }
                  />
                  White years
                </label>
                <label className={panelStyles.field}>
                  Blend
                  <select
                    value={colouring.yearsBlend ?? ""}
                    onChange={(e) =>
                      setColouring((c) => ({
                        ...c,
                        yearsBlend: (e.target.value || undefined) as
                          | YearsBlend
                          | undefined,
                      }))
                    }
                  >
                    <option value="">
                      Projects preset&apos;s ({years.blend})
                    </option>
                    {YEARS_BLENDS.map((blend) => (
                      <option key={blend} value={blend}>
                        {blend}
                      </option>
                    ))}
                  </select>
                </label>
                <Range
                  label="Opacity"
                  unit="fraction"
                  value={colouring.yearsOpacity ?? DEFAULT_YEARS_OPACITY}
                  min={0}
                  max={1}
                  step={0.01}
                  onChange={(yearsOpacity) =>
                    setColouring((c) => ({ ...c, yearsOpacity }))
                  }
                />
              </>
            )}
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
            {!brightness && (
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
            )}
          </PanelSection>
        )}
      </Panel>
    </ProjectSettingsProvider>
  );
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
