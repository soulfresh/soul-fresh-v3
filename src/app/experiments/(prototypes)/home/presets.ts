import presets from "../intro/presets.json";
import type { IntroPreset } from "../intro/settings";

/**
 * The intro prototype's presets, which choose the logo and its motion. A
 * plain module, not part of the client component, so the server page can
 * read them too.
 */
export const PRESETS = presets as IntroPreset[];
