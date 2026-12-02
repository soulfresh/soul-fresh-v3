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
 * How quickly the shown progress catches up with the scroll, as a time
 * constant in seconds: each such interval closes about two thirds of the
 * gap, so it's nearly there after three.
 */
const SMOOTHING = 0.1;

/** Closer than this to the scroll's progress, the shown progress snaps to it. */
const REST = 0.001;

/**
 * The longest step the smoothing takes, in seconds, so returning to a
 * background tab doesn't skip the catch-up.
 */
const MAX_STEP = 0.1;

/**
 * Moves the `ProjectVideo` with the id `videoId` as the reveal prototype
 * moves its placeholders, with the same shared maths, so tuning the reveal
 * tunes this too. As the video comes fully into view it grows from half
 * size and its clip morphs from the shrunk rectangle to the full video.
 * Its shadow falls away from a light at
 * the left of the window, halfway down, so it turns up or down as the
 * video scrolls past, and lengthens, lightens and unstretches as the video
 * grows.
 * Each time the video is fully revealed it picks a new point count, layout
 * and direction, so its next morph moves differently. Renders nothing.
 *
 * The scroll sets where the morph should be, and the shown progress eases
 * after it over time (see `SMOOTHING`), rather than jumping with it. A
 * quick scroll on a phone can cross the whole morph in a few frames, and
 * the page scrolls on its own thread, more often than the script runs, so
 * following it exactly looks jittery; easing plays it out smoothly.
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
    // The progress shown, easing after the scroll's; starts where the
    // scroll puts it, so nothing animates on load.
    let progress = morphProgress(visibleFraction(video));
    let lastTime = 0;

    let frame = 0;
    const update = (time?: number) => {
      frame = 0;
      const target = morphProgress(visibleFraction(video));
      const dt =
        time && lastTime ? Math.min((time - lastTime) / 1000, MAX_STEP) : 0;
      lastTime = time ?? 0;
      progress += (target - progress) * (1 - Math.exp(-dt / SMOOTHING));
      if (Math.abs(target - progress) < REST) progress = target;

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
        "--video-radius": `${look.cornerRadius}px`,
        "--shadow-motion-opacity": `${look.shadowOpacity}`,
        "--shadow-transform": look.shadowTransform,
        "--shadow-origin": look.shadowOrigin,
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
  }, [videoId, scopeId, width, height, settings, enhanced]);

  return null;
}

const MOTION_VARS = [
  "--video-lift",
  "--video-scale",
  "--video-clip",
  "--video-cover",
  "--video-radius",
  "--shadow-motion-opacity",
  "--shadow-transform",
  "--shadow-origin",
];
