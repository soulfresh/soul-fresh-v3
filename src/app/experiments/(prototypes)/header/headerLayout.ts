import type React from "react";

import type { HeaderSettings } from "./settings";
import { DEFAULT_TAGLINE } from "./taglineMotion";

/** Where the background gradient's hues start without an offset. */
const DEFAULT_START_HUE = 90;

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
 * gradient starts at the settings' hue.
 */
export function hueOffset(settings: HeaderSettings) {
  return settings.startHue - DEFAULT_START_HUE;
}

/**
 * What header.module.scss reads from the settings, for the header and the
 * page: the custom properties it lays them out with, and its blend flags.
 * The corner's properties go on both, as the header is outside the page.
 */
export function layoutProps(settings: HeaderSettings) {
  const corner = {
    "--logo-switch": rem(settings.trigger),
    "--corner-height": rem(settings.cornerHeight),
    "--corner-margin": rem(settings.cornerMargin),
  };
  return {
    header: {
      style: corner as React.CSSProperties,
      "data-blend": settings.difference || undefined,
    },
    page: {
      style: {
        ...corner,
        "--tagline-max": rem(settings.tagline.fontSize),
        "--tagline-line-height": settings.tagline.lineHeight,
        "--tagline-peek": settings.tagline.peek,
      } as React.CSSProperties,
      "data-logo-blend": settings.difference || undefined,
      "data-tagline-blend": settings.tagline.difference || undefined,
    },
  };
}
