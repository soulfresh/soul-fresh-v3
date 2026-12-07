import type { PhaseSettings } from "./PhaseControls";
import type { TaglineSettings } from "./taglineMotion";

/**
 * Everything the header prototype's presets keep: the logos' and tagline's
 * motion and layout. Not the logo or the starting hue, which the homepage
 * picks at random on each load (see `hues.ts`), nor the background
 * drawing, whose order is shuffled on every load.
 */
export interface HeaderSettings {
  entrance: PhaseSettings;
  corner: PhaseSettings;
  /** How far down the page the corner move starts, in rem. */
  trigger: number;
  /** The logo's height in the corner, in rem. */
  cornerHeight: number;
  /** The logo's distance from the corner, in rem. */
  cornerMargin: number;
  tagline: TaglineSettings;
  /** Draw the logo white with a difference blend. */
  difference: boolean;
}

export interface HeaderPreset extends HeaderSettings {
  name: string;
}

/** A starting hue saved from the header prototype's panel. */
export interface HuePreset {
  name: string;
  /** The background gradient's first hue, in degrees. */
  startHue: number;
}

/**
 * The background gradient's colouring saved from the header prototype's
 * panel: its saturation and brightness (HSL lightness), as percentages.
 */
export interface BrightnessPreset {
  name: string;
  saturation: number;
  brightness: number;
}
