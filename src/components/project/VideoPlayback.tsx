"use client";

import React from "react";

import { useCssFlag } from "@/components/motion/useCssFlag";
import { useEnhanced } from "@/components/panel/NoJsToggle";
import type { VideoSource } from "@/components/reveal/videoSources";

/**
 * How much of the video must be on screen for it to play, so where two
 * videos share the screen, only the one mostly on it decodes. A phone's
 * screen is rarely taller than one video and its gap, so this keeps it to
 * one at a time.
 */
const PLAY_THRESHOLD = 0.5;

/**
 * Plays the video in the `ProjectVideo` with the id `videoId`, muted and
 * looping, only while at least `PLAY_THRESHOLD` of it is on screen, and
 * pauses it when less is. Pausing also mutes it again, should the visitor
 * have unmuted it (`AudioToggle`): sound shouldn't come back on its own as
 * they scroll, and browsers may refuse to resume a video with sound
 * outside a gesture. Renders nothing.
 *
 * Where the video's CSS sets `--video-small: on`, as it does on phones,
 * the video plays from `smallSources` instead of the sources the server
 * rendered: the first the browser can play. On a phone the video is a
 * third of its natural width, so the large encode only costs decoding.
 * Resizing across the breakpoint switches back.
 *
 * Without JavaScript, or with reduced motion, it doesn't play on its own,
 * and shows its poster.
 */
export function VideoPlayback({
  videoId,
  smallSources = [],
}: {
  videoId: string;
  /** The video's small encodes, in order of preference. */
  smallSources?: VideoSource[];
}) {
  const { enhanced } = useEnhanced("playback");
  const small = useCssFlag(videoId, "--video-small");

  // Swap in the small encode. Setting `src` on the video overrides its
  // <source> children, which React rendered and still owns, so they're
  // left alone; removing it restores them.
  React.useEffect(() => {
    const video = document.getElementById(videoId)?.querySelector("video");
    if (!enhanced || !small || !video) return;
    const source = smallSources.find(({ type }) => video.canPlayType(type));
    if (!source) return;
    video.src = source.src;
    return () => {
      video.removeAttribute("src");
      video.load();
    };
  }, [videoId, enhanced, small, smallSources]);

  React.useEffect(() => {
    const video = document.getElementById(videoId)?.querySelector("video");
    if (!enhanced || !video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Browsers only autoplay muted video. React sets `muted` as a property
    // rather than an attribute, so make sure before playing.
    video.muted = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= PLAY_THRESHOLD) {
          // Rejects if playback is interrupted, e.g. by scrolling away.
          video.play().catch(() => {});
        } else {
          video.pause();
          video.muted = true;
        }
      },
      { threshold: PLAY_THRESHOLD },
    );
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
      video.muted = true;
    };
  }, [videoId, enhanced]);

  return null;
}
