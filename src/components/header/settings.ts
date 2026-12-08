import type { DrawingName } from "@/components/background-drawing/drawings";
import type { YearsBlend } from "@/components/project/ProjectSettings";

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
  /**
   * The tagline's `mix-blend-mode`, to try against the colouring. Unset,
   * the header preset's: overlay, or exclusion with its difference blend
   * on, which also wins over this.
   */
  taglineBlend?: TaglineBlend;
  /**
   * The projects' years' colour: white on dark gradients, so their blend
   * can lighten rather than darken. Unset, black.
   */
  yearsColor?: YearsColor;
  /** The years' blend, over the projects preset's. */
  yearsBlend?: YearsBlend;
  /** How opaque the years are, 0 to 1. Unset, `DEFAULT_YEARS_OPACITY`. */
  yearsOpacity?: number;
  /**
   * The background drawings' opacities, 0 to 1, by drawing, for those
   * that need another than their own on this colouring.
   */
  drawingOpacity?: Partial<Record<DrawingName, number>>;
}

/** The years' opacity without a brightness preset's. */
export const DEFAULT_YEARS_OPACITY = 0.1;

/** A brightness preset's settings, without its name. */
export type Colouring = Omit<BrightnessPreset, "name">;

/** The colours the projects' years can be drawn in. */
export type YearsColor = "black" | "white";

/** The blend modes the header prototype offers the tagline. */
export const TAGLINE_BLENDS = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "color-dodge",
  "color-burn",
  "hard-light",
  "soft-light",
  "difference",
  "exclusion",
  "hue",
  "saturation",
  "color",
  "luminosity",
  "plus-lighter",
] as const;

export type TaglineBlend = (typeof TAGLINE_BLENDS)[number];
