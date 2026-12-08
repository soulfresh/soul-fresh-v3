"use client";

import React from "react";

import {
  GRADIENT_BRIGHTNESS,
  GRADIENT_SATURATION,
} from "@/components/background-gradient";
import {
  BRIGHTNESS_PRESETS,
  brightnessVars,
} from "@/components/header/brightness";
import type { Colouring } from "@/components/header/settings";

import styles from "./panel.module.scss";
import { setUrlParam, useUrlParam } from "./urlParam";

export type { Colouring };

/**
 * The query parameter naming the brightness preset, kept across reloads,
 * here and by the prototypes' `PresetControls` for the same presets.
 */
export const BRIGHTNESS_PARAM = "brightness";
/** Its value for no preset. */
const NONE = "none";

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
 * Applies a colouring to the page as `brightnessVars` on the document's
 * root, inline, so over a page's own rules for them, and clears them when
 * it's unset or the panel leaves.
 */
export function useColouring(colouring: Colouring | undefined) {
  // Compared by value, so a colouring built each render doesn't reapply.
  const vars = colouring && JSON.stringify(brightnessVars(colouring));
  React.useEffect(() => {
    if (!vars) return;
    const root = document.documentElement;
    const entries = Object.entries(JSON.parse(vars) as Record<string, string>);
    for (const [property, value] of entries) {
      root.style.setProperty(property, value);
    }
    return () => {
      for (const [property] of entries) root.style.removeProperty(property);
    };
  }, [vars]);
}

/**
 * A picker for one of the brightness presets saved from the header
 * prototype, for settings panels on pages with the `BackgroundGradient`,
 * applied with `useColouring`. The choice lives in the URL's
 * `?brightness=` (`BRIGHTNESS_PARAM`) so a reload keeps it: the first
 * preset without one, or None for the gradient's defaults.
 */
export function BrightnessPresetSelect() {
  const brightness =
    useUrlParam(BRIGHTNESS_PARAM) ?? BRIGHTNESS_PRESETS[0]?.name ?? NONE;
  useColouring(BRIGHTNESS_PRESETS.find((p) => p.name === brightness));

  return (
    <label className={styles.field}>
      Brightness preset
      <select
        value={brightness}
        onChange={(e) => setUrlParam(BRIGHTNESS_PARAM, e.target.value)}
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
