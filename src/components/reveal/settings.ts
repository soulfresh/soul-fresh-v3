import { defaultMorphSettings, type MorphSettings } from "@/components/panel/MorphControls";
import type { EasingName } from "@/components/motion/easings";

/** Everything the reveal's settings panel controls. */
export interface RevealSettings {
  /**
   * The morph settings every placeholder shares. Each placeholder picks its
   * own point count, seed and angle, so those only apply until it does.
   */
  morph: MorphSettings;
  /** The easing for each placeholder's scroll scale. */
  scaleEasing: EasingName;
  /** Space between placeholders, in vh. */
  gap: number;
  /** The shadow's opacity at full size, 0–1. */
  shadowOpacity: number;
  /** The shadow's opacity when shrunk, 0–1. */
  outShadowOpacity: number;
  /**
   * Where the light that casts the shadows is over the page, as fractions
   * of the viewport's width and height; it may sit outside it.
   */
  lightX: number;
  lightY: number;
  /** How high the light is above the page, in px. */
  lightHeight: number;
  /** How high the placeholders float above the page at full size, in px. */
  elevation: number;
  /** How high the placeholders float above the page when shrunk, in px. */
  outElevation: number;
}

export interface RevealPreset extends RevealSettings {
  name: string;
}

export const DEFAULT_SETTINGS: RevealSettings = {
  morph: {
    ...defaultMorphSettings,
    spacing: 2,
    pointDuration: 0.3,
    easing: "easeInOutCubic",
  },
  scaleEasing: "easeInOutSine",
  gap: 16,
  shadowOpacity: 0.17,
  outShadowOpacity: 0.3,
  lightX: 0,
  lightY: 0.5,
  lightHeight: 1200,
  elevation: 120,
  outElevation: 20,
};
