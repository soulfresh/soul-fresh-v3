import type { IntroPreset } from "../intro/settings";

import presets from "./presets.json";

/**
 * The presets saved from this prototype's settings panel, which choose the
 * logo and its motion. A plain module, not part of the client component,
 * so the server page can read them too.
 */
export const PRESETS = presets as IntroPreset[];
