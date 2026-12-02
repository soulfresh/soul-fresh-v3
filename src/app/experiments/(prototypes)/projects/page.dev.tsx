import { visibleProjects } from "@/app/projects";
import { BackgroundGradient } from "@/components/background-gradient";

import { FullWindowDrawing } from "../../FullWindowDrawing";
import type { RevealItem } from "../reveal/RevealPrototype";
import { posterFrame, videoSources } from "../reveal/videoSources";
import { videoSize } from "../reveal/videoSize";

import { PRESETS } from "./presets";
import { ProjectVideo } from "./ProjectVideo";
import styles from "./projects.module.scss";

// As in the reveal prototype, only projects with a video preview are shown.
const items: RevealItem[] = visibleProjects
  .filter((p) => p.preview?.type === "video")
  .map((p) => ({
    id: p.id,
    name: p.name,
    ...videoSize(p),
    sources: videoSources(p),
    poster: posterFrame(p),
  }));

/**
 * The homepage's projects at rest, rendered on the server with no
 * JavaScript: each video fully revealed, sized to fit the window up to its
 * natural size, with the first reveal preset's gap and shadow. The reveal
 * prototype's motion comes next.
 */
export default function ProjectsExperiment() {
  if (PRESETS.length === 0) {
    return <p>No reveal presets. Save one in the reveal prototype.</p>;
  }
  const settings = PRESETS[0];

  return (
    <div className={styles.page}>
      <BackgroundGradient count={visibleProjects.length} />
      <FullWindowDrawing />
      <main className={styles.projects}>
        <h1 className={styles.heading}>Projects</h1>
        <ul
          className={styles.list}
          style={{ "--gap": `${settings.gap}vh` } as React.CSSProperties}
        >
          {items.map((item) => (
            <li key={item.id}>
              <ProjectVideo item={item} settings={settings} />
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
