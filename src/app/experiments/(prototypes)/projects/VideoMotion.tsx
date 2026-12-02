"use client";

import React from "react";

import {
  randomAngle,
  randomPointLayout,
  type MorphSettings,
} from "../../MorphControls";
import {
  morphFrame,
  morphOutlines,
  type MorphOutlines,
} from "../../MorphingRect";
import { useEnhanced } from "../../NoJsToggle";
import { toClipPolygon } from "../morph/morph";
import {
  fromLight,
  morphProgress,
  revealLook,
  shadowDirection,
  visibleFraction,
} from "../reveal/revealMotion";
import type { RevealSettings } from "../reveal/settings";

/**
 * Moves the `ProjectVideo` with the id `videoId` as the reveal prototype
 * moves its placeholders, with the same shared maths, so tuning the reveal
 * tunes this too. As the video comes fully into view it grows from half
 * size and its clip morphs from the shrunk rectangle to the full video,
 * which fades up as it's uncovered. Its shadow falls away from a light at
 * the left of the window, halfway down, so it turns up or down as the
 * video scrolls past, and lengthens and unstretches as the video grows.
 * Each time the video is fully revealed it picks a new point count, layout
 * and direction, so its next morph moves differently. Renders nothing.
 *
 * `width` and `height` are the video's natural size, which the morph's
 * points are placed in, as the reveal places them.
 *
 * The custom properties go on the element with the id `scopeId`, if
 * given, so others there, such as a title over the video, can follow the
 * video's scale too. `--video-lift` is how far it has grown, eased, 0 to 1,
 * for anything that fades with it.
 *
 * The server renders the video at rest: full size and unclipped, with its
 * shadow straight across at `shadowDistance`, as it is when the video is
 * centred in the window. This only sets the custom properties the video's
 * CSS reads, once enhanced and without reduced motion, so it stays at rest
 * otherwise.
 */
export function VideoMotion({
  videoId,
  scopeId,
  width,
  height,
  settings,
}: {
  videoId: string;
  /** An ancestor of the video to set the properties on, if not the video. */
  scopeId?: string;
  width: number;
  height: number;
  settings: RevealSettings;
}) {
  const { enhanced } = useEnhanced();

  React.useEffect(() => {
    const video = document.getElementById(videoId);
    if (!enhanced || !video) return;
    const scope = (scopeId && document.getElementById(scopeId)) || video;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // The morph settings, with the video's own points and direction once it
    // has picked them, and the outlines they make.
    let morph: MorphSettings = settings.morph;
    let outlines: MorphOutlines = morphOutlines(width, height, morph);
    let lastProgress = -1;

    let frame = 0;
    const update = () => {
      frame = 0;
      const progress = morphProgress(visibleFraction(video));
      // Just fully revealed: pick new points and a new direction.
      if (progress === 0 && lastProgress !== 0) {
        morph = { ...morph, ...randomPointLayout(), angle: randomAngle() };
        outlines = morphOutlines(width, height, morph);
      }
      lastProgress = progress;

      const shape = morphFrame(outlines, progress, morph);
      const look = revealLook(
        progress,
        shape,
        shadowDirection(fromLight(video), settings.shadowTilt),
        {
          ...settings,
          outShadowStretch: settings.stretchShadow
            ? settings.outShadowStretch
            : 1,
        },
      );
      const vars = {
        "--video-lift": `${look.lift}`,
        "--video-scale": `${look.scale}`,
        "--video-clip": toClipPolygon(shape.shape, width, height),
        "--video-cover": `${shape.coverScale}`,
        "--video-opacity": `${look.videoOpacity}`,
        "--video-radius": `${look.cornerRadius}px`,
        "--shadow-transform": look.shadowTransform,
        "--shadow-origin": look.shadowOrigin,
      };
      for (const [name, value] of Object.entries(vars)) {
        scope.style.setProperty(name, value);
      }
    };
    // Coalesce scroll and resize events into one measurement per frame.
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      for (const name of MOTION_VARS) scope.style.removeProperty(name);
    };
  }, [videoId, scopeId, width, height, settings, enhanced]);

  return null;
}

const MOTION_VARS = [
  "--video-lift",
  "--video-scale",
  "--video-clip",
  "--video-cover",
  "--video-opacity",
  "--video-radius",
  "--shadow-transform",
  "--shadow-origin",
];
