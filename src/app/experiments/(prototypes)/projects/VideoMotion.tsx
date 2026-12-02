"use client";

import React from "react";

import { easings } from "../../easings";
import { useEnhanced } from "../../NoJsToggle";
import {
  fromLight,
  morphProgress,
  OUT_SCALE,
  shadowDirection,
  visibleFraction,
} from "../reveal/revealMotion";
import type { RevealSettings } from "../reveal/settings";

/**
 * Scales the `ProjectVideo` with the id `videoId` and moves its shadow as
 * the reveal prototype does, without the morph. The video grows from
 * `OUT_SCALE` to full size as it comes fully into view. Its shadow falls
 * away from a light at the left of the window, halfway down, so it turns
 * up or down as the video scrolls past, and grows from
 * `outShadowDistance` to `shadowDistance` and back to unstretched as the
 * video comes into view. Renders nothing.
 *
 * The custom properties go on the element with the id `scopeId`, if
 * given, so others there, such as a title over the video, can follow the
 * video's scale too.
 *
 * The server renders the video at rest: full size, with its shadow
 * straight across at `shadowDistance`, as it is when the video is centred
 * in the window. This only sets the custom properties the video's CSS
 * reads, once enhanced and without reduced motion, so it stays at rest
 * otherwise.
 */
export function VideoMotion({
  videoId,
  scopeId,
  settings,
}: {
  videoId: string;
  /** An ancestor of the video to set the properties on, if not the video. */
  scopeId?: string;
  settings: RevealSettings;
}) {
  const { enhanced } = useEnhanced();

  React.useEffect(() => {
    const video = document.getElementById(videoId);
    if (!enhanced || !video) return;
    const scope = (scopeId && document.getElementById(scopeId)) || video;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      for (const [name, value] of Object.entries(motionVars(video, settings))) {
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
  }, [videoId, scopeId, settings, enhanced]);

  return null;
}

const MOTION_VARS = [
  "--video-lift",
  "--video-scale",
  "--shadow-x",
  "--shadow-y",
  "--shadow-stretch",
  "--shadow-origin",
];

/**
 * How far the video has come into view, eased (`--video-lift`, 0 shrunk to
 * 1 full size, for anything that fades with it), its scale, and its
 * shadow's offset, stretch and stretch origin, for `video` where it is.
 */
function motionVars(video: Element, settings: RevealSettings) {
  // Eased from shrunk (0) to fully in view (1).
  const lift = easings[settings.scaleEasing](
    1 - morphProgress(visibleFraction(video)),
  );
  const distance =
    settings.outShadowDistance +
    (settings.shadowDistance - settings.outShadowDistance) * lift;
  const [dx, dy] = shadowDirection(fromLight(video), settings.shadowTilt);
  const outStretch = settings.stretchShadow ? settings.outShadowStretch : 1;
  const stretch = outStretch + (1 - outStretch) * lift;
  return {
    "--video-lift": `${lift}`,
    "--video-scale": `${OUT_SCALE + (1 - OUT_SCALE) * lift}`,
    "--shadow-x": `${dx * distance}px`,
    "--shadow-y": `${dy * distance}px`,
    "--shadow-stretch": `${stretch}`,
    // Stretch from the edge nearest the light, as the reveal does.
    "--shadow-origin": `50% ${50 * (1 - dy)}%`,
  };
}
