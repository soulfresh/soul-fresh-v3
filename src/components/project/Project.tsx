import type { Project as ProjectData } from "@/app/data";

import { layoutTitle } from "@/components/header/calSansLayout";
import type { RevealItem } from "@/components/reveal/RevealItem";
import { posterFrame, videoSources } from "@/components/reveal/videoSources";
import { videoSize } from "@/components/reveal/videoSize";

import { AudioToggle } from "./AudioToggle";
import { PRESETS } from "./presets";
import { ProjectDetails } from "./ProjectDetails";
import { ProjectMotion } from "./ProjectMotion";
import { ProjectVideo, videoSizeVars } from "./ProjectVideo";

import styles from "./project.module.scss";

/**
 * A project as the homepage will show it: its title over its video, and
 * its details under it, or beside it on large screens, as on the current
 * homepage, all lined up with the video's left edge. The details and
 * projects prototypes both show projects with this, so they look and move
 * the same.
 *
 * The server lays out its title and renders it at rest, with the first reveal preset's shadow.
 * Once mounted, the title rises over the video, the video morphs, shrinks
 * and grows, and its shadow moves, as the reveal prototype's do, and the
 * details trail the scroll on springs, all with the settings of the
 * `ProjectSettings` it must be inside.
 *
 * Projects with sound (`audio`) get an `AudioToggle` under the video, at its
 * right edge; every video starts muted (see `VideoPlayback`).
 *
 * `color`, if given, colours the title, and, darkened, the company and
 * links in the details (`--project-color` and `data-colored`, which the
 * homepage's `ProjectColors` sets instead, from the gradient behind each
 * title). Without one the title is white, blended with the gradient, and
 * the details black.
 *
 * `project` must have a video preview, and there must be a reveal preset.
 */
export function Project({
  project,
  color,
}: {
  project: ProjectData;
  color?: string;
}) {
  const projectId = `${project.id}-project`;
  const videoId = `${project.id}-video`;
  const item: RevealItem = {
    id: project.id,
    name: project.name,
    ...videoSize(project),
    sources: videoSources(project),
    poster: posterFrame(project),
  };

  return (
    <article
      id={projectId}
      className={`${styles.project} ${styles.sized}`}
      style={
        {
          ...videoSizeVars(item),
          ...(color && { "--project-color": color }),
        } as React.CSSProperties
      }
      data-colored={color ? true : undefined}
    >
      <ProjectMotion
        name={item.name}
        title={layoutTitle(item.name)}
        videoId={videoId}
        scopeId={projectId}
        width={item.width}
        height={item.height}
        smallSources={videoSources(project, "small")}
      />
      <div className={styles.media}>
        <ProjectVideo item={item} settings={PRESETS[0]} id={videoId} />
        {project.audio && (
          <div className={`${styles.audio} ${styles.sized}`}>
            <AudioToggle videoId={videoId} />
          </div>
        )}
        <ProjectDetails project={project} />
      </div>
    </article>
  );
}
