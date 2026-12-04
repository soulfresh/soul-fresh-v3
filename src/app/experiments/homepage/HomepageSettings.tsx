"use client";

import { PRESETS as PROJECTS_PRESETS } from "../(prototypes)/projects/presets";
import { NoJsToggle, useEnhanced } from "../NoJsToggle";
import { Panel } from "../Panel";
import panelStyles from "../panel.module.scss";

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
