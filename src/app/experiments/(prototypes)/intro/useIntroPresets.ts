"use client";

import { useJsonFile } from "../../useJsonFile";

import type { PhaseSettings } from "./PhaseControls";
import type { TaglineSettings } from "./Tagline";

/**
 * Everything the intro's settings panel controls, except the background
 * drawing, whose order is shuffled on every load.
 */
export interface IntroSettings {
  /** The saved logo's id. */
  logo: string;
  entrance: PhaseSettings;
  corner: PhaseSettings;
  /** How far down the page the corner move starts, in CSS px. */
  trigger: number;
  /** The logo's height in the corner, in CSS px. */
  cornerHeight: number;
  /** The logo's distance from the corner, in CSS px. */
  cornerMargin: number;
  tagline: TaglineSettings;
  /** The background gradient's first hue, in degrees. */
  startHue: number;
  /** Draw the logo white with a difference blend. */
  difference: boolean;
}

export interface IntroPreset extends IntroSettings {
  name: string;
}

/**
 * Named snapshots of the intro's settings, persisted to presets.json.
 * `onLoaded` is called with the stored presets once they arrive.
 */
export function useIntroPresets(onLoaded?: (presets: IntroPreset[]) => void) {
  const {
    value: presets,
    loaded,
    error,
    set,
    retry,
  } = useJsonFile<IntroPreset[]>("/experiments/intro/presets", [], onLoaded);

  // Saving under an existing name replaces that preset in place.
  const save = (preset: IntroPreset) =>
    set(
      presets.some((p) => p.name === preset.name)
        ? presets.map((p) => (p.name === preset.name ? preset : p))
        : [...presets, preset],
    );

  return { presets, loaded, error, save, retry };
}
