"use client";

import React from "react";

import {
  randomAngle,
  randomPointLayout,
  type MorphSettings,
} from "@/components/panel/MorphControls";
import {
  morphFrame,
  morphOutlines,
  type MorphOutlines,
} from "@/components/motion/MorphingRect";
import { useEnhanced } from "@/components/panel/NoJsToggle";
import { toClipPolygon } from "@/components/motion/morph";
import {
  easeProgress,
  fromLight,
  morphProgress,
  revealLook,
  visibleFraction,
} from "@/components/reveal/revealMotion";
import type { RevealSettings } from "@/components/reveal/settings";

/**
 * Moves the `ProjectVideo` with the id `videoId` as the reveal prototype
 * moves its placeholders, with the same shared maths, so tuning the reveal
 * tunes this too. As the video comes fully into view it grows from half
 * size and its clip morphs from the shrunk rectangle to the full video.
 * Its shadow is cast by a point light above the page, so it falls away
 * from the light and passes smoothly under the video as the video passes
 * it, and falls further and lightens as the video grows and rises.
 * It picks its own random point count, layout and direction as it comes
 * near the screen, and new ones each time it's fully revealed, so no two
 * morphs move alike. Renders nothing.
 *
 * The scroll sets where the morph should be, and the shown progress eases
 * after it over time (see `easeProgress`), rather than jumping with it.
 *
 * `width` and `height` are the video's natural size, which the morph's
 * points are placed in, as the reveal places them.
 *
 * The custom properties go on the element with the id `scopeId`, if
 * given, so others there, such as a title over the video, can follow the
 * video's scale too. `--video-lift` is how far it has grown, eased, 0 to 1,
 * for anything that fades with it, and `--video-reveal` the same before
 * the settings' easing, for anything that eases it its own way.
 *
 * The server renders the video at rest: full size and unclipped, with its
 * shadow as the light casts it when the video is centred in the window. This only sets the custom properties the video's
 * CSS reads, once enhanced and without reduced motion, so it stays at rest
 * otherwise. It also only runs while `near`, which the caller measures
 * (see `useNearView` and `ProjectMotion`), so a long list of videos only
 * moves the few in sight.
 */
export function VideoMotion({
  videoId,
  scopeId,
  width,
  height,
  settings,
  near,
}: {
  videoId: string;
  /** An ancestor of the video to set the properties on, if not the video. */
  scopeId?: string;
  width: number;
  height: number;
  settings: RevealSettings;
  /** Whether the video is near the screen. */
  near: boolean;
}) {
  const { enhanced } = useEnhanced("video");

  React.useEffect(() => {
    const video = document.getElementById(videoId);
    if (!enhanced || !near || !video) return;
    const scope = (scopeId && document.getElementById(scopeId)) || video;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // The morph settings, with the video's own points and direction, and
    // the outlines they make. Picked here, as well as each time it's fully
    // revealed, so no two videos share them as they first come into view.
    let morph: MorphSettings = {
      ...settings.morph,
      ...randomPointLayout(),
      angle: randomAngle(),
    };
    let outlines: MorphOutlines = morphOutlines(width, height, morph);
    let lastProgress = -1;
    // The progress shown, easing after the scroll's; starts where the
    // scroll puts it, so nothing animates on load.
    let progress = morphProgress(visibleFraction(video));
    let lastTime = 0;

    let frame = 0;
    const update = (time?: number) => {
      frame = 0;
      const target = morphProgress(visibleFraction(video));
      const dt = time && lastTime ? (time - lastTime) / 1000 : 0;
      lastTime = time ?? 0;
      progress = easeProgress(progress, target, dt);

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
        fromLight(video, [settings.lightX, settings.lightY]),
        settings,
      );
      const vars = {
        "--video-lift": `${look.lift}`,
        "--video-reveal": `${1 - progress}`,
        "--video-scale": `${look.scale}`,
        "--video-clip": toClipPolygon(shape.shape, width, height),
        "--video-cover": `${shape.coverScale}`,
        "--video-radius": `${look.cornerRadius}px`,
        "--shadow-motion-opacity": `${look.shadowOpacity}`,
        "--shadow-transform": look.shadowTransform,
      };
      for (const [name, value] of Object.entries(vars)) {
        scope.style.setProperty(name, value);
      }

      // Keep easing until caught up; the next scroll starts it again.
      if (progress !== target) {
        frame = requestAnimationFrame(update);
      } else {
        lastTime = 0;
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
  }, [videoId, scopeId, width, height, settings, enhanced, near]);

  return null;
}

const MOTION_VARS = [
  "--video-lift",
  "--video-reveal",
  "--video-scale",
  "--video-clip",
  "--video-cover",
  "--video-radius",
  "--shadow-motion-opacity",
  "--shadow-transform",
];
