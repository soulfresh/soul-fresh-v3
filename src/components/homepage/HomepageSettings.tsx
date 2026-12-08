"use client";

import React from "react";

import {
  BRIGHTNESS_PROPERTY,
  SATURATION_PROPERTY,
} from "@/components/background-gradient";
import { BRIGHTNESS_PRESETS } from "@/components/header/brightness";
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
 * projects preset, which reloads the page to show it, the brightness
 * preset, saved from the header prototype, and how the corner
 * navigation's words move, starting from `NAV_MOTION`.
 */
export function HomepageSettings() {
  const { jsOff } = useEnhanced();
  const projects = useProjectsPreset();
  // The brightness preset's name, from the URL so a reload keeps it: the
  // first to start, or NONE for the gradient's defaults.
  const brightness = useBrightnessParam() ?? BRIGHTNESS_PRESETS[0]?.name ?? NONE;
  const colouring = BRIGHTNESS_PRESETS.find((p) => p.name === brightness);
  useRootProperty(SATURATION_PROPERTY, percent(colouring?.saturation));
  useRootProperty(BRIGHTNESS_PROPERTY, percent(colouring?.brightness));
  // As the header prototype tries blends: white, so the blend shows.
  useRootProperty("--tagline-blend", colouring?.taglineBlend);
  useRootProperty("--tagline-fill", colouring?.taglineBlend && "#fff");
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
      <label className={panelStyles.field}>
        Brightness preset
        <select
          value={brightness}
          onChange={(e) => setBrightnessParam(e.target.value)}
        >
          <option value={NONE}>None</option>
          {BRIGHTNESS_PRESETS.map((p) => (
            <option key={p.name} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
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

/** The query parameter naming the brightness preset, kept across reloads. */
const BRIGHTNESS_PARAM = "brightness";
/** Its value for no preset. */
const NONE = "none";
/** Fired on the window after `setBrightnessParam` rewrites the URL. */
const BRIGHTNESS_EVENT = "brightnesspreset";

const subscribeBrightness = (listener: () => void) => {
  window.addEventListener("popstate", listener);
  window.addEventListener(BRIGHTNESS_EVENT, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(BRIGHTNESS_EVENT, listener);
  };
};

/** The URL's brightness preset name, or null without one. */
function useBrightnessParam() {
  return React.useSyncExternalStore(
    subscribeBrightness,
    () => new URLSearchParams(window.location.search).get(BRIGHTNESS_PARAM),
    () => null,
  );
}

/** Put the brightness preset `name` in the URL, without reloading. */
function setBrightnessParam(name: string) {
  const url = new URL(window.location.href);
  url.searchParams.set(BRIGHTNESS_PARAM, name);
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new Event(BRIGHTNESS_EVENT));
}

/** A percentage for a custom property, or nothing. */
function percent(value: number | undefined) {
  return value === undefined ? undefined : `${value}%`;
}

/**
 * Sets a custom property on the document's root, where the window's
 * background reads it too, while `value` is set, and clears it otherwise
 * and when the panel leaves.
 */
function useRootProperty(property: string, value: string | undefined) {
  React.useEffect(() => {
    if (value === undefined) return;
    const root = document.documentElement;
    root.style.setProperty(property, value);
    return () => {
      root.style.removeProperty(property);
    };
  }, [property, value]);
}
