import { visibleProjects } from "@/app/projects";

import type { RevealItem } from "../reveal/RevealPrototype";
import { posterFrame, videoSources } from "../reveal/videoSources";
import { videoSize } from "../reveal/videoSize";
import { PRESETS } from "../projects/presets";
import { ProjectVideo, videoSizeVars } from "../projects/ProjectVideo";
import projectStyles from "../projects/projects.module.scss";

import { ProjectDetails } from "./ProjectDetails";
import { ProjectTitle } from "./ProjectTitle";

import styles from "./details.module.scss";

// The first project with a video, as the projects prototype shows it.
const project = visibleProjects.find((p) => p.preview?.type === "video");

/**
 * A place to work out a project's details: the first project's title over
 * its video at rest, as in the projects prototype, and its details under
 * it, or beside it on large screens, as on the homepage, all lined up
 * with the video's left edge, with a window's height of space
 * above and below it so it scrolls fully into and out of view. A solid
 * background stands in for the gradient.
 */
export default function DetailsExperiment() {
  if (!project) return <p>No project has a video.</p>;
  if (PRESETS.length === 0) {
    return <p>No reveal presets. Save one in the reveal prototype.</p>;
  }
  const item: RevealItem = {
    id: project.id,
    name: project.name,
    ...videoSize(project),
    sources: videoSources(project),
    poster: posterFrame(project),
  };

  return (
    <main className={styles.details}>
      <article
        className={`${styles.project} ${projectStyles.sized}`}
        style={
          {
            ...videoSizeVars(item),
            "--shadow-distance": `${PRESETS[0].shadowDistance}px`,
          } as React.CSSProperties
        }
      >
        <ProjectTitle name={item.name} />
        <div className={styles.media}>
          <ProjectVideo item={item} settings={PRESETS[0]} />
          <ProjectDetails project={project} />
        </div>
      </article>
    </main>
  );
}
