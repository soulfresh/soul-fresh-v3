"use client";

import React from "react";

import {
  BRIGHTNESS_PROPERTY,
  GRADIENT_BRIGHTNESS,
  GRADIENT_SATURATION,
  SATURATION_PROPERTY,
} from "@/components/background-gradient";
import { PRESETS as PROJECTS_PRESETS } from "@/components/projects/presets";
import { EasingSelect } from "@/components/panel/EasingSelect";
import { NoJsToggle, useEnhanced } from "@/components/panel/NoJsToggle";
import { Panel } from "@/components/panel/Panel";
import { PanelSection } from "@/components/panel/PanelSection";
import panelStyles from "@/components/panel/panel.module.scss";
import { Range } from "@/components/panel/Range";

import { showProjectsPreset, useProjectsPreset } from "./HomepageProjects";
import {
  NAV_MOTION,
  replayNav,
  setNavSettings,
  useNavStore,
  type NavSettings,
} from "./navSettings";

/**
 * The homepage's settings panel, rendered only in development: No JS, the
 * projects preset, which reloads the page to show it, the background
 * gradient's saturation and brightness, and how the corner navigation's
 * words move, starting from `NAV_MOTION`.
 */
export function HomepageSettings() {
  const { jsOff } = useEnhanced();
  const projects = useProjectsPreset();
  const [saturation, setSaturation] = React.useState(GRADIENT_SATURATION);
  const [brightness, setBrightness] = React.useState(GRADIENT_BRIGHTNESS);
  useGradientProperty(SATURATION_PROPERTY, saturation);
  useGradientProperty(BRIGHTNESS_PROPERTY, brightness);
  const nav = useNavStore().settings ?? NAV_MOTION;
  const setNav = <K extends keyof NavSettings>(key: K, v: NavSettings[K]) =>
    setNavSettings({ ...nav, [key]: v });
  const setStagger = <K extends keyof NavSettings["motion"]>(
    key: K,
    v: NavSettings["motion"][K],
  ) => setNav("motion", { ...nav.motion, [key]: v });

  return (
    <Panel>
      <NoJsToggle checked={jsOff} />
      <label className={panelStyles.field}>
        Projects preset
        <select
          value={projects.name}
          onChange={(e) => showProjectsPreset(e.target.value)}
        >
          {PROJECTS_PRESETS.map((p) => (
            <option key={p.name} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <PanelSection title="Gradient" defaultOpen>
        <Range
          label="Saturation"
          unit="percent"
          value={saturation}
          min={0}
          max={100}
          step={1}
          onChange={setSaturation}
        />
        <Range
          label="Brightness"
          unit="percent"
          value={brightness}
          min={0}
          max={100}
          step={1}
          onChange={setBrightness}
        />
      </PanelSection>
      <PanelSection title="Nav motion">
        <button type="button" onClick={replayNav}>
          Replay
        </button>
        <Range
          label="Point duration"
          unit="fraction"
          value={nav.pointDuration}
          min={0.05}
          max={1}
          step={0.01}
          onChange={(v) => setNav("pointDuration", v)}
        />
        <Range
          label="Play length"
          unit="seconds"
          value={nav.seconds}
          min={0.1}
          max={5}
          step={0.05}
          onChange={(v) => setNav("seconds", v)}
        />
        <Range
          label="Scale"
          unit="times"
          value={nav.scale}
          min={0.1}
          max={3}
          step={0.05}
          onChange={(v) => setNav("scale", v)}
        />
        <Range
          label="Swap gap"
          unit="seconds"
          value={nav.gap}
          min={0}
          max={2}
          step={0.05}
          onChange={(v) => setNav("gap", v)}
        />
        <EasingSelect
          label="Point easing"
          value={nav.easing}
          onChange={(v) => setNav("easing", v)}
        />
        <Range
          label="Stagger"
          unit="seconds"
          value={nav.motion.stagger}
          min={0}
          max={3}
          step={0.05}
          onChange={(v) => setStagger("stagger", v)}
        />
        <EasingSelect
          label="Stagger easing"
          value={nav.motion.staggerEasing}
          onChange={(v) => setStagger("staggerEasing", v)}
        />
      </PanelSection>
    </Panel>
  );
}

/**
 * Sets one of the gradient's custom properties on the document's root,
 * where the window's background reads it too, and clears it when the panel
 * leaves, back to the gradient's default.
 */
function useGradientProperty(property: string, percent: number) {
  React.useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty(property, `${percent}%`);
    return () => {
      root.style.removeProperty(property);
    };
  }, [property, percent]);
}
