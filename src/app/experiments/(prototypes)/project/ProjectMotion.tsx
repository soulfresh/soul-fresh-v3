"use client";

import { useEnhanced } from "../../NoJsToggle";

import type { TitleLayout } from "../header/pathGlyphs";

import { DetailsFade } from "./DetailsFade";
import { ProjectTitle } from "./ProjectTitle";
import { useProjectSettings } from "./ProjectSettings";
import { ScrollSpring } from "./ScrollSpring";
import { VideoMotion } from "./VideoMotion";
import { VideoPlayback } from "./VideoPlayback";

import styles from "./project.module.scss";

/**
 * A project's motion, with the settings of the `ProjectSettings` around
 * it: its title, rising with the header preset's tagline motion (the server
 * renders the first preset's), blended or plain white, the video's motion
 * and shadow from the reveal preset, the springs the details in `scopeId`
 * trail the scroll on, where its CSS turns them on, and the details' fade
 * by their own place on screen. The video plays while it's on screen.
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
}) {
  const { headerPreset, tagline, reveal, spring, titleBlend } =
    useProjectSettings();
  const { enhanced } = useEnhanced();

  return (
    <>
      {/* Keyed by preset, so choosing one rises afresh. */}
      <ProjectTitle
        key={headerPreset}
        name={name}
        layout={title}
        videoId={videoId}
        motion={tagline}
        enhanced={enhanced}
        className={titleBlend ? undefined : styles.unblended}
      />
      <VideoMotion
        videoId={videoId}
        scopeId={scopeId}
        width={width}
        height={height}
        settings={reveal}
      />
      <VideoPlayback videoId={videoId} />
      <ScrollSpring scopeId={scopeId} spring={spring} />
      <DetailsFade scopeId={scopeId} easing={reveal.scaleEasing} />
    </>
  );
}
