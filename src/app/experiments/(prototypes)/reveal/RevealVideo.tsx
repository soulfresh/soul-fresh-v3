"use client";

import React from "react";

import type { EasingName } from "../../easings";
import type { MorphSettings } from "../../MorphControls";
import { useMorphShape } from "../../MorphingRect";
import { toClipPolygon, type Point } from "../morph/morph";
import { PointsOverlay } from "../../PointsOverlay";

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
  /**
   * How far the shadow falls from the video at full size and when shrunk,
   * in px before the placeholder's scale. It moves between the two as the
   * placeholder scales, so a shorter distance when shrunk makes the
   * placeholder seem to sink towards its shadow as it moves away.
   */
  shadowDistance: number;
  outShadowDistance: number;
  /** The direction the shadow falls in, as a unit vector. */
  shadowDirection: Point;
  /**
   * How much the shadow is stretched vertically when shrunk, away from the
   * light; 1 leaves it unstretched. It eases back to 1 as the placeholder
   * scales up, so the shadow spreads as the placeholder moves away from the
   * light.
   */
  outShadowStretch: number;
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
 * scaled and rounded like the video so the corners match. Its offset
 * follows the scroll scale, from `outShadowDistance` when shrunk to
 * `shadowDistance`, in `shadowDirection`, its opacity from
 * `outShadowOpacity` to `shadowOpacity`, and it is stretched
 * vertically by up to `outShadowStretch`.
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
  shadowDistance,
  outShadowDistance,
  shadowDirection,
  outShadowStretch,
  ref,
}: Props) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const morph = useMorphShape(width, height, progress, settings, seedOffset);
  const { shape, coverScale } = morph;
  const { scale, cornerRadius, shadowTransform, shadowOrigin, ...look } =
    revealLook(progress, morph, shadowDirection, {
      scaleEasing,
      shadowOpacity,
      outShadowOpacity,
      shadowDistance,
      outShadowDistance,
      outShadowStretch,
    });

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
            transformOrigin: shadowOrigin,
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
