import { defaultMorphSettings, type MorphSettings } from "../../MorphControls";
import type { EasingName } from "../../easings";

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
  /** How far the shadow falls at full size, in px. */
  shadowDistance: number;
  /** How far the shadow falls when shrunk, in px. */
  outShadowDistance: number;
  /** Scales how far shadows turn up or down. */
  shadowTilt: number;
  /** Stretch the shadow vertically when shrunk. */
  stretchShadow: boolean;
  /** The shadow's vertical stretch when shrunk, used only with `stretchShadow`. */
  outShadowStretch: number;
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
  shadowDistance: 80,
  outShadowDistance: 12,
  shadowTilt: 4,
  stretchShadow: true,
  outShadowStretch: 1.5,
};
