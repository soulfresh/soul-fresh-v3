import type { PhaseSettings } from "./PhaseControls";
import type { TaglineSettings } from "./taglineMotion";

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
