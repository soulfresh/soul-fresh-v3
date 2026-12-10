import { visibleProjects } from "@/app/projects";

import { PROJECTS_ID } from "@/components/homepage/sections";
import { PRESETS } from "@/components/project/presets";
import { Project } from "@/components/project/Project";

import { EnhancedList } from "./EnhancedList";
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
 * `Project`), so tuning a project there tunes them all. The server renders
 * them at rest, with no JavaScript, spaced by the first reveal preset's
 * gap, doubled on small screens and without JavaScript (see
 * `EnhancedList`).
 * Once enhanced, on large screens, their years drift behind them (see
 * `ProjectYears`). Must be inside `ProjectSettings` or
 * `ProjectSettingsProvider`, and there must be a reveal preset.
 */
export function ProjectList() {
  return (
    <section
      id={PROJECTS_ID}
      className={styles.projects}
      aria-labelledby="projects-heading"
    >
      <ProjectYears projects={projectYears} />
      {/* For screen readers, which otherwise meet the videos with no
          heading. */}
      <h2 id="projects-heading" className={styles.heading}>
        Projects
      </h2>
      <EnhancedList
        className={styles.list}
        style={{ "--gap": `${PRESETS[0].gap}vh` } as React.CSSProperties}
      >
        {projects.map((project) => (
          <li key={project.id}>
            <Project project={project} />
          </li>
        ))}
      </EnhancedList>
    </section>
  );
}
