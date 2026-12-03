import { visibleProjects } from "@/app/projects";
import { BackgroundGradient } from "@/components/background-gradient";

import { FullWindowDrawing } from "../../FullWindowDrawing";
import { PRESETS } from "../project/presets";
import { Project } from "../project/Project";
import { ProjectSettings } from "../project/ProjectSettings";

import { ProjectYears } from "./ProjectYears";

import styles from "./projects.module.scss";

// As in the reveal prototype, only projects with a video preview are shown.
const projects = visibleProjects.filter((p) => p.preview?.type === "video");

// The element `Project` renders for each, with its year, for the years
// behind them.
const projectYears = projects.map((p) => ({
  id: `${p.id}-project`,
  year: p.year,
}));

/**
 * The homepage's projects, each as the details prototype shows it (see
 * `Project`), so tuning a project there tunes them all here. The server
 * renders them at rest, with no JavaScript, spaced by the first reveal
 * preset's gap. Once enhanced, on large screens, their years
 * drift behind them (see `ProjectYears`).
 */
export default function ProjectsExperiment() {
  if (PRESETS.length === 0) {
    return <p>No reveal presets. Save one in the reveal prototype.</p>;
  }

  return (
    <div className={styles.page}>
      <BackgroundGradient count={visibleProjects.length} />
      <FullWindowDrawing />
      <ProjectSettings years presets="/experiments/projects/presets">
        <ProjectYears projects={projectYears} />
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
