"use client";

import { useEnhanced } from "@/components/panel/NoJsToggle";
import { useNearView } from "@/components/motion/useNearView";

import type { TitleLayout } from "@/components/header/pathGlyphs";
import type { VideoSource } from "@/components/reveal/videoSources";

import { DetailsFade } from "./DetailsFade";
import { ProjectTitle } from "./ProjectTitle";
import { useProjectSettings } from "./ProjectSettings";
import { ScrollSpring } from "./ScrollSpring";
import { VideoMotion } from "./VideoMotion";
import { VideoPlayback } from "./VideoPlayback";

import styles from "./project.module.scss";

/**
 * A project's motion, with the settings of the `ProjectSettings` around
 * it: its title, rising as the settings' title rise says (as the header's
 * tagline rises), blended or plain white, the video's motion
 * and shadow from the reveal preset, the springs the details in `scopeId`
 * trail the scroll on, where its CSS turns them on, and the details' fade
 * by their own place on screen. The video plays while it's on screen, from
 * `smallSources` on phones.
 *
 * The video's motion, the springs and the fade only run while the project
 * is near the screen, measured once here (see `useNearView`) and shared,
 * rather than by each of them.
 *
 * `width` and `height` are the video's natural size, for its morph.
 */
export function ProjectMotion({
  name,
  title,
  videoId,
  scopeId,
  width,
  height,
  smallSources,
}: {
  name: string;
  /** The name's letters, laid out on the server (`layoutTitle`). */
  title: TitleLayout;
  /** The video the title rises over. */
  videoId: string;
  /** The project, which holds the details. */
  scopeId: string;
  width: number;
  height: number;
  /** The video's small encodes, for phones (see `VideoPlayback`). */
  smallSources?: VideoSource[];
}) {
  const { title: rise, reveal, spring, titleBlend } = useProjectSettings();
  const { enhanced } = useEnhanced("title");
  const near = useNearView(scopeId);

  return (
    <>
      {/* Keyed by its rise, so changing it rises afresh. */}
      <ProjectTitle
        key={JSON.stringify(rise)}
        name={name}
        layout={title}
        videoId={videoId}
        motion={rise}
        enhanced={enhanced}
        className={titleBlend ? undefined : styles.unblended}
      />
      <VideoMotion
        videoId={videoId}
        scopeId={scopeId}
        width={width}
        height={height}
        settings={reveal}
        near={near}
      />
      <VideoPlayback videoId={videoId} smallSources={smallSources} />
      <ScrollSpring scopeId={scopeId} spring={spring} near={near} />
      <DetailsFade scopeId={scopeId} easing={reveal.scaleEasing} near={near} />
    </>
  );
}
