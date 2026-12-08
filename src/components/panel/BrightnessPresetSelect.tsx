"use client";

import React from "react";

import {
  BRIGHTNESS_PROPERTY,
  GRADIENT_BRIGHTNESS,
  GRADIENT_SATURATION,
  SATURATION_PROPERTY,
} from "@/components/background-gradient";
import { BRIGHTNESS_PRESETS } from "@/components/header/brightness";
import type { BrightnessPreset } from "@/components/header/settings";

import styles from "./panel.module.scss";

/** A brightness preset's settings, without its name. */
export type Colouring = Omit<BrightnessPreset, "name">;

/**
 * The colouring a brightness preset keeps, or the gradient's defaults
 * without one; a preset saved before a setting was kept leaves it unset.
 */
export function pickColouring(preset: Colouring | undefined): Colouring {
  const { saturation, brightness, ...rest } = preset ?? {};
  return {
    saturation: saturation ?? GRADIENT_SATURATION,
    brightness: brightness ?? GRADIENT_BRIGHTNESS,
    ...rest,
  };
}

/**
 * Applies a colouring to the page as custom properties on the document's
 * root, where the window's background reads them too, and clears them
 * when it's unset or the panel leaves: the gradient's saturation and
 * brightness, the tagline's blend, drawn white so the blend shows as the
 * header prototype tries them, and the years' colour, blend and opacity
 * (see `ProjectYears`).
 */
export function useColouring(colouring: Colouring | undefined) {
  useRootProperty(SATURATION_PROPERTY, percent(colouring?.saturation));
  useRootProperty(BRIGHTNESS_PROPERTY, percent(colouring?.brightness));
  useRootProperty("--tagline-blend", colouring?.taglineBlend);
  useRootProperty("--tagline-fill", colouring?.taglineBlend && "#fff");
  useRootProperty("--years-color", colouring?.yearsColor);
  useRootProperty("--years-blend", colouring?.yearsBlend);
  useRootProperty("--years-opacity", colouring?.yearsOpacity?.toString());
}

/**
 * The query parameter naming the brightness preset, kept across reloads,
 * here and by the prototypes' `PresetControls` for the same presets.
 */
export const BRIGHTNESS_PARAM = "brightness";
/** Its value for no preset. */
const NONE = "none";
/** Fired on the window after `setBrightnessParam` rewrites the URL. */
const BRIGHTNESS_EVENT = "brightnesspreset";

/**
 * A picker for one of the brightness presets saved from the header
 * prototype, for settings panels on pages with the `BackgroundGradient`,
 * applied with `useColouring`. The choice lives in the URL's
 * `?brightness=` (`BRIGHTNESS_PARAM`) so a reload keeps it: the first
 * preset without one, or None for the gradient's defaults.
 */
export function BrightnessPresetSelect() {
  const brightness =
    useBrightnessParam() ?? BRIGHTNESS_PRESETS[0]?.name ?? NONE;
  useColouring(BRIGHTNESS_PRESETS.find((p) => p.name === brightness));

  return (
    <label className={styles.field}>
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
  );
}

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
 * Sets a custom property on the document's root while `value` is set, and
 * clears it otherwise and when the panel leaves.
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
