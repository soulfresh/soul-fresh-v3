import { visibleProjects } from "@/app/projects";
import { BackgroundGradient } from "@/components/background-gradient";

import { FullWindowDrawing } from "../../FullWindowDrawing";
import { PRESETS } from "../project/presets";
import { Project } from "../project/Project";
import { ProjectSettings } from "../project/ProjectSettings";

import styles from "./projects.module.scss";

// As in the reveal prototype, only projects with a video preview are shown.
const projects = visibleProjects.filter((p) => p.preview?.type === "video");

/**
 * The homepage's projects, each as the details prototype shows it (see
 * `Project`), so tuning a project there tunes them all here. The server
 * renders them at rest, with no JavaScript, spaced by the first reveal
 * preset's gap.
 */
export default function ProjectsExperiment() {
  if (PRESETS.length === 0) {
    return <p>No reveal presets. Save one in the reveal prototype.</p>;
  }

  return (
    <div className={styles.page}>
      <BackgroundGradient count={visibleProjects.length} />
      <FullWindowDrawing />
      <ProjectSettings>
        <main className={styles.projects}>
          <h1 className={styles.heading}>Projects</h1>
          <ul
            className={styles.list}
            style={{ "--gap": `${PRESETS[0].gap}vh` } as React.CSSProperties}
          >
            {projects.map((project) => (
              <li key={project.id}>
                <Project project={project} />
              </li>
            ))}
          </ul>
        </main>
      </ProjectSettings>
    </div>
  );
}
