"use client";

import React from "react";

import { easings, type EasingName } from "../../easings";
import type { MorphSettings } from "../../MorphControls";
import { useMorphShape } from "../../MorphingRect";
import { toClipPolygon, type Point } from "../morph/morph";
import { PointsOverlay } from "../../PointsOverlay";

import type { VideoSource } from "./videoSources";
import styles from "./reveal.module.scss";

/** The video's opacity at its shrunk ("out") size. */
const OUT_OPACITY = 0.5;

/** The placeholder's scale while at most half of it is on screen. */
const OUT_SCALE = 0.5;

/** Corner radius of the video on screen, in px, whatever its scale. */
const CORNER_RADIUS = 5;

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
  /** Opacity of the shadow behind the clip shape, 0–1. */
  shadowOpacity: number;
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
 * furthest. Its opacity follows the same timing, from `OUT_OPACITY` when
 * shrunk to fully opaque. The whole placeholder also scales from
 * `OUT_SCALE` to full size as it scrolls into view, following `progress`
 * through `scaleEasing`. It plays, muted, only while some of it is on screen.
 *
 * The clip goes on a wrapper rather than the video, since a clip path
 * scales along with the element it clips. The point overlay sits outside
 * the clipped wrapper so its markers aren't cut off. A copy of the clip
 * shape sits behind the video, offset, as its shadow, with a box inside
 * scaled and rounded like the video so the corners match. Its offset
 * follows the scroll scale, from `outShadowDistance` when shrunk to
 * `shadowDistance`, in `shadowDirection`, and it is stretched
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
  shadowDistance,
  outShadowDistance,
  shadowDirection,
  outShadowStretch,
  ref,
}: Props) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const { shape, coverScale, furthest } = useMorphShape(
    width,
    height,
    progress,
    settings,
    seedOffset,
  );

  // Eased from shrunk (0) to full size (1), the reverse of `progress`.
  const lift = easings[scaleEasing](1 - progress);
  const scale = OUT_SCALE + (1 - OUT_SCALE) * lift;
  const shadowShift =
    outShadowDistance + (shadowDistance - outShadowDistance) * lift;
  const [dx, dy] = shadowDirection;
  const shadowStretch = outShadowStretch + (1 - outShadowStretch) * lift;
  const shadowTransform = `translate(${dx * shadowShift}px, ${dy * shadowShift}px) scaleY(${shadowStretch})`;
  // Stretch from the edge nearest the light: the top when the shadow falls
  // straight down, the bottom when straight up, and in between otherwise,
  // so the anchor slides rather than jumps as the placeholder passes the
  // light.
  const shadowOrigin = `50% ${50 * (1 - dy)}%`;

  const clipPath = toClipPolygon(shape, width, height);
  // The video's scale and rounded corners, which its shadow copies so the
  // two have the same outline.
  const cover: React.CSSProperties = {
    transform: `scale(${coverScale})`,
    // Both transforms scale the radius too, so undo them.
    borderRadius: CORNER_RADIUS / (coverScale * scale),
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
            style={{ ...cover, background: `rgb(0 0 0 / ${shadowOpacity})` }}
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
            style={{ ...cover, opacity: 1 - (1 - OUT_OPACITY) * furthest }}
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
