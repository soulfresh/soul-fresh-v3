import presets from "@/components/reveal/presets.json";
import type { RevealPreset } from "@/components/reveal/settings";

/**
 * The reveal prototype's presets, which choose the videos' motion and
 * shadows. A plain module, not part of a client component, so the server
 * page can read them too.
 */
export const PRESETS = presets as RevealPreset[];
