import type { ProjectsPreset } from "../project/ProjectSettings";

import presets from "./presets.json";

/**
 * The presets saved from this prototype's settings panel, which choose the
 * header and reveal presets the projects move with, and the rest of their
 * settings. A plain module, not part of the client component, so the
 * homepage's server page can read them too.
 */
export const PRESETS = presets as ProjectsPreset[];
