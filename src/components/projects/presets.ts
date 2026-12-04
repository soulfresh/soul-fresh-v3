import type { ProjectsPreset } from "@/components/project/ProjectSettings";

import presets from "./presets.json";

/**
 * The presets saved from the projects prototype's settings panel, which keep how
 * the titles rise, choose the reveal preset the projects move with, and
 * keep the rest of their settings. A plain module, not part of the client component, so the
 * homepage's server page can read them too.
 */
export const PRESETS = presets as ProjectsPreset[];
