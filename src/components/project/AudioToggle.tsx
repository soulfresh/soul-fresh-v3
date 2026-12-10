"use client";

import React from "react";

import { useEnhanced } from "@/components/panel/NoJsToggle";

import styles from "./project.module.scss";

const video = (videoId: string) =>
  document.getElementById(videoId)?.querySelector("video") ?? null;

/** A speaker, with waves while sound is on and a cross while it's muted. */
const ICONS = {
  muted: (
    <svg viewBox="0 0 24 24">
      <path d="M4 9h3.5L12 5v14l-4.5-4H4z" />
      <path
        d="M16 9.5l5 5M21 9.5l-5 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  ),
  sound: (
    <svg viewBox="0 0 24 24">
      <path d="M4 9h3.5L12 5v14l-4.5-4H4z" />
      <path
        d="M15.5 9.25a4 4 0 0 1 0 5.5M18 6.75a7.5 7.5 0 0 1 0 10.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  ),
};

/**
 * Mutes and unmutes the video in the `ProjectVideo` with the id `videoId`,
 * for projects whose previews have sound (`audio` in the data). Browsers
 * only autoplay muted video, so every video starts muted and stays so
 * until the visitor presses this; unmuting also plays the video if it was
 * paused. `VideoPlayback` mutes a video again when it scrolls away, so
 * sound never comes back on its own, and the button follows: the video's
 * own `muted` is the one source of truth, read through `volumechange`.
 *
 * Rendered on the server muted, but hidden until enhanced, as without
 * JavaScript it would do nothing (see the stylesheet). Styled like the
 * header's `ThemeSwitch`.
 */
export function AudioToggle({ videoId }: { videoId: string }) {
  const { enhanced } = useEnhanced("playback");
  const [muted, setMuted] = React.useState(true);

  React.useEffect(() => {
    const element = video(videoId);
    if (!enhanced || !element) return;
    const sync = () => setMuted(element.muted);
    sync();
    element.addEventListener("volumechange", sync);
    return () => element.removeEventListener("volumechange", sync);
  }, [videoId, enhanced]);

  const toggle = () => {
    const element = video(videoId);
    if (!element) return;
    element.muted = !element.muted;
    // Allowed here, in a user gesture, even with sound.
    if (!element.muted && element.paused) element.play().catch(() => {});
  };

  return (
    <button
      type="button"
      className={styles.audioToggle}
      aria-label={muted ? "Unmute" : "Mute"}
      aria-pressed={!muted}
      data-enhanced={enhanced || undefined}
      onClick={toggle}
    >
      {muted ? ICONS.muted : ICONS.sound}
    </button>
  );
}
