import { visibleProjects } from "@/app/projects";
import { BackgroundGradient } from "@/components/background-gradient";

import { FullWindowDrawing } from "@/components/panel/FullWindowDrawing";
import { PRESETS } from "@/components/project/presets";
import { ProjectSettings } from "./ProjectSettingsPanel";

import { ProjectList } from "@/components/projects/ProjectList";

import styles from "@/components/projects/projects.module.scss";

/**
 * The homepage's projects on their own (see `ProjectList`), with the
 * settings panel to tune them and save presets of their settings.
 */
export default function ProjectsExperiment() {
  if (PRESETS.length === 0) {
    return <p>No reveal presets. Save one in the reveal prototype.</p>;
  }

  return (
    <div className={styles.page}>
      <BackgroundGradient count={visibleProjects.length} />
      <FullWindowDrawing />
      <ProjectSettings
        years
        brightness
        presets="/experiments/projects/presets"
      >
        <main>
          <ProjectList />
        </main>
      </ProjectSettings>
    </div>
  );
}
