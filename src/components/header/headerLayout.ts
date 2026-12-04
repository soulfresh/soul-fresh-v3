import type React from "react";

import type { HeaderSettings } from "./settings";
import { DEFAULT_TAGLINE } from "./taglineMotion";

/** Where the background gradient's hues start without an offset. */
export const DEFAULT_START_HUE = 90;

/** Presets store lengths as rem, so they follow the reader's font size. */
const rem = (n: number) => `${n}rem`;

/**
 * A preset's settings. Presets saved before a tagline setting existed lack
 * it, so it falls back to the default. The preset's name comes along, and
 * saving replaces it.
 */
export function presetSettings(preset: HeaderSettings): HeaderSettings {
  return { ...preset, tagline: { ...DEFAULT_TAGLINE, ...preset.tagline } };
}

/**
 * Degrees to turn the background gradient's and drawings' hues by, so the
 * gradient starts at `startHue`.
 */
export function hueOffset(startHue: number) {
  return startHue - DEFAULT_START_HUE;
}

/**
 * The custom properties header.module.scss lays the header and the page out
 * with, from the settings: the corner's and tagline's sizes, and the logos'
 * and tagline's blends, set only when they blend. Set on both the header
 * and the page, as the header is outside the page, or on an element around
 * both (see `layoutRules`).
 */
export function layoutVars(settings: HeaderSettings): Record<string, string> {
  const { tagline } = settings;
  return {
    "--logo-switch": rem(settings.trigger),
    "--corner-height": rem(settings.cornerHeight),
    "--corner-margin": rem(settings.cornerMargin),
    "--tagline-max": rem(tagline.fontSize),
    "--tagline-line-height": String(tagline.lineHeight),
    "--tagline-peek": String(tagline.peek),
    // Exclusion with black changes nothing, so blended, they're white.
    ...(settings.difference && {
      "--logo-fill": "#fff",
      "--logo-blend": "exclusion",
    }),
    ...(tagline.difference && {
      "--tagline-fill": "#fff",
      "--tagline-blend": "exclusion",
    }),
  };
}

/** `layoutVars` as an inline style. */
export function layoutStyle(settings: HeaderSettings) {
  return layoutVars(settings) as React.CSSProperties;
}

/**
 * CSS rules that lay the header out by whichever of `presets` an ancestor's
 * `attribute` names, by its index. For a page that picks one before it's
 * drawn, as the homepage does.
 */
export function layoutRules(presets: HeaderSettings[], attribute: string) {
  return presets
    .map((preset, i) => {
      const vars = Object.entries(layoutVars(presetSettings(preset)))
        .map(([name, value]) => `${name}: ${value};`)
        .join(" ");
      return `[${attribute}="${i}"] { ${vars} }`;
    })
    .join("\n");
}
