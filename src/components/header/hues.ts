import hues from "./hues.json";
import type { HuePreset } from "./settings";

/**
 * The starting hues saved from the header prototype's settings panel, for the
 * background gradient and drawings. A plain module, like `presets.ts`, so
 * the server page can read them too.
 */
export const HUES = hues as HuePreset[];
