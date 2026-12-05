"use client";

import { PRESETS as PROJECTS_PRESETS } from "@/components/projects/presets";
import { NoJsToggle, useEnhanced } from "@/components/panel/NoJsToggle";
import { Panel } from "@/components/panel/Panel";
import panelStyles from "@/components/panel/panel.module.scss";

import { showProjectsPreset, useProjectsPreset } from "./HomepageProjects";

/**
 * The homepage's settings panel, rendered only in development: No JS, and
 * the projects preset, which reloads the page to show it.
 */
export function HomepageSettings() {
  const { jsOff } = useEnhanced();
  const projects = useProjectsPreset();

  return (
    <Panel>
      <NoJsToggle checked={jsOff} />
      <label className={panelStyles.field}>
        Projects preset
        <select
          value={projects.name}
          onChange={(e) => showProjectsPreset(e.target.value)}
        >
          {PROJECTS_PRESETS.map((p) => (
            <option key={p.name} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
    </Panel>
  );
}
