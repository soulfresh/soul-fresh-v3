"use client";

import React from "react";

import type { EasingName } from "@/components/motion/easings";
import type { MorphSettings } from "@/components/panel/MorphControls";
import { useMorphShape } from "@/components/motion/MorphingRect";
import { toClipPolygon, type Point } from "@/components/motion/morph";
import { PointsOverlay } from "@/components/panel/PointsOverlay";

import { revealLook } from "./revealMotion";
import type { VideoSource } from "./videoSources";
import styles from "./reveal.module.scss";

interface Props {
  /** The video's natural size, in px. */
  width: number;
  height: number;
  sources: VideoSource[];
  poster?: string;
  title: string;
  /** 0 is fully revealed, 1 is clipped to the shrunk rectangle. */
  progress: number;
  settings: MorphSettings;
  seedOffset: number;
  /** Eases the placeholder's scale as it scrolls into view. */
  scaleEasing: EasingName;
  /**
   * Opacity of the shadow behind the clip shape at full size and when
   * shrunk, 0–1. It moves between the two as the placeholder scales, so a
   * darker shadow when shrunk makes it seem closer to the placeholder.
   */
  shadowOpacity: number;
  outShadowOpacity: number;
  /** The placeholder's centre relative to the light, in px. */
  lightOffset: Point;
  /** How high the light is above the page, in px. */
  lightHeight: number;
  /**
   * How high the placeholder floats above the page at full size and when
   * shrunk, in px. It moves between the two as the placeholder scales.
   */
  elevation: number;
  outElevation: number;
  ref?: React.Ref<HTMLDivElement>;
}

/**
 * A project video, clipped to the morphing rectangle and scaled so the
 * morph is always uncovering video: half size while the mask is shrunk,
 * growing to its natural size in step with the point that has moved
 * furthest. The whole placeholder also scales from
 * `OUT_SCALE` to full size as it scrolls into view, following `progress`
 * through `scaleEasing`. It plays, muted, only while some of it is on screen.
 *
 * The clip goes on a wrapper rather than the video, since a clip path
 * scales along with the element it clips. The point overlay sits outside
 * the clipped wrapper so its markers aren't cut off. A copy of the clip
 * shape sits behind the video, offset, as its shadow, with a box inside
 * scaled and rounded like the video so the corners match. The light at
 * `lightOffset` and `lightHeight` casts it, with the placeholder floating
 * from `outElevation` when shrunk to `elevation` as it scales, and its
 * opacity follows from `outShadowOpacity` to `shadowOpacity` (see
 * `revealLook`).
 *
 * The scroll scale goes on an inner wrapper so the outer element, which the
 * caller measures for visibility, keeps its natural size; scaling what is
 * measured would feed back into the progress.
 */
export function RevealVideo({
  width,
  height,
  sources,
  poster,
  title,
  progress,
  settings,
  seedOffset,
  scaleEasing,
  shadowOpacity,
  outShadowOpacity,
  lightOffset,
  lightHeight,
  elevation,
  outElevation,
  ref,
}: Props) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const morph = useMorphShape(width, height, progress, settings, seedOffset);
  const { shape, coverScale } = morph;
  const { scale, cornerRadius, shadowTransform, ...look } = revealLook(
    progress,
    morph,
    lightOffset,
    {
      scaleEasing,
      shadowOpacity,
      outShadowOpacity,
      lightHeight,
      elevation,
      outElevation,
    },
  );

  const clipPath = toClipPolygon(shape, width, height);
  // The video's scale and rounded corners, which its shadow copies so the
  // two have the same outline.
  const cover: React.CSSProperties = {
    transform: `scale(${coverScale})`,
    borderRadius: cornerRadius,
  };

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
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
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={styles.placeholder} style={{ width, height }}>
      <div className={styles.scaler} style={{ transform: `scale(${scale})` }}>
        <div
          className={styles.shadow}
          style={{
            clipPath,
            transform: shadowTransform,
          }}
          aria-hidden
        >
          <div
            style={{
              ...cover,
              background: `rgb(0 0 0 / ${look.shadowOpacity})`,
            }}
          />
        </div>
        <div className={styles.clip} style={{ clipPath }}>
          <video
            ref={videoRef}
            width={width}
            height={height}
            poster={poster}
            title={title}
            muted
            loop
            playsInline
            preload="metadata"
            style={cover}
          >
            {sources.map((source) => (
              <source key={source.src} src={source.src} type={source.type} />
            ))}
          </video>
        </div>
        {settings.showPoints && (
          <svg
            className={styles.points}
            viewBox={`0 0 ${width} ${height}`}
            aria-hidden
          >
            <PointsOverlay shape={shape} />
          </svg>
        )}
      </div>
    </div>
  );
}
