import brightness from "./brightness.json";
import type { BrightnessPreset } from "./settings";

/**
 * The background gradient's saturation and brightness presets saved from
 * the header prototype's settings panel. A plain module, like `hues.ts`,
 * so the server page can read them too.
 */
export const BRIGHTNESS_PRESETS = brightness as BrightnessPreset[];
