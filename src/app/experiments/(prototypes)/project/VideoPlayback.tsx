"use client";

import React from "react";

import { useEnhanced } from "../../NoJsToggle";

/**
 * Plays the video in the `ProjectVideo` with the id `videoId`, muted and
 * looping, only while some of it is on screen, as the reveal prototype's
 * do, and pauses it when it leaves. Renders nothing.
 *
 * Without JavaScript, or with reduced motion, it doesn't play on its own,
 * and shows its poster.
 */
export function VideoPlayback({ videoId }: { videoId: string }) {
  const { enhanced } = useEnhanced("playback");

  React.useEffect(() => {
    const video = document.getElementById(videoId)?.querySelector("video");
    if (!enhanced || !video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Browsers only autoplay muted video. React sets `muted` as a property
    // rather than an attribute, so make sure before playing.
    video.muted = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        // Rejects if playback is interrupted, e.g. by scrolling away.
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [videoId, enhanced]);

  return null;
}
