import { visibleProjects } from "@/app/projects";

import { PRESETS } from "@/components/project/presets";
import { Project } from "@/components/project/Project";
import { ProjectSettings } from "@/components/project/ProjectSettings";

import styles from "./details.module.scss";

// The first project with a video, as the projects prototype shows it.
const project = visibleProjects.find((p) => p.preview?.type === "video");

/**
 * A place to work out a project's details: the first project, as the
 * projects prototype shows each (see `Project`), with a window's height of
 * space above and below it so it scrolls fully into and out of view. A
 * solid background stands in for the gradient.
 */
export default function DetailsExperiment() {
  if (!project) return <p>No project has a video.</p>;
  if (PRESETS.length === 0) {
    return <p>No reveal presets. Save one in the reveal prototype.</p>;
  }

  return (
    <main className={styles.details}>
      <ProjectSettings>
        <Project project={project} color="purple" />
      </ProjectSettings>
    </main>
  );
}
