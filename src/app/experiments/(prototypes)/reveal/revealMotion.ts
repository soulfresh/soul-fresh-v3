import { easings, type EasingName } from "../../easings";
import type { Point } from "../morph/morph";

/**
 * Where the reveal's placeholders are and how far they've come into view,
 * shared by the reveal prototype and the prototypes built from it.
 */

/**
 * How much of the element is inside the viewport, 0..1, as a fraction of
 * the most of it that can fit. An element taller than the viewport counts
 * as fully visible once it fills the viewport, so it can still reach 1.
 */
export function visibleFraction(el: Element): number {
  const { top, bottom, height } = el.getBoundingClientRect();
  const fits = Math.min(height, window.innerHeight);
  if (fits <= 0) return 0;
  const visible = Math.min(bottom, window.innerHeight) - Math.max(top, 0);
  return Math.min(1, Math.max(0, visible / fits));
}

/**
 * Where the light that casts the placeholders' shadows sits, as fractions
 * of the viewport: at its left edge, halfway down.
 */
export const LIGHT: Point = [0, 0.5];

/** Where a placeholder sits relative to the light before it is measured. */
export const UNMEASURED: Point = [1, 0];

/** The element's centre relative to the light, in px. */
export function fromLight(el: Element): Point {
  const { left, top, width, height } = el.getBoundingClientRect();
  return [
    left + width / 2 - LIGHT[0] * window.innerWidth,
    top + height / 2 - LIGHT[1] * window.innerHeight,
  ];
}

/**
 * The direction a shadow falls in, as a unit vector: away from the light,
 * so placeholders above it cast their shadows upwards and those below it
 * downwards. `tilt` scales the vertical part first, so 0 always points
 * straight across and higher values turn further up or down.
 */
export function shadowDirection([dx, dy]: Point, tilt: number): Point {
  const tilted = dy * tilt;
  const length = Math.hypot(dx, tilted);
  return length > 0 ? [dx / length, tilted / length] : [1, 0];
}

/**
 * Maps visibility to morph progress: shrunk (1) while at most half is on
 * screen, full size (0) once all of it is, or once it fills the viewport.
 */
export function morphProgress(visible: number): number {
  return 1 - Math.min(1, Math.max(0, (visible - 0.5) / 0.5));
}

/**
 * How quickly the shown progress catches up with the scroll, as a time
 * constant in seconds: each such interval closes about two thirds of the
 * gap, so it's nearly there after three.
 */
export const SMOOTHING = 0.1;

/** Closer than this to the scroll's progress, the shown progress snaps to it. */
const REST = 0.001;

/**
 * The longest step the smoothing takes, in seconds, so returning to a
 * background tab doesn't skip the catch-up.
 */
const MAX_STEP = 0.1;

/**
 * The progress to show `dt` seconds after `shown`, easing towards the
 * scroll's `target` (see `SMOOTHING`) rather than jumping with it. A quick
 * scroll on a phone can cross the whole morph in a few frames, and the
 * page scrolls on its own thread, more often than the script runs, so
 * following the scroll exactly looks jittery; easing plays it out
 * smoothly. Snaps to `target` once close, so callers can keep animating
 * until it equals `target`, and spot arrivals at exactly 0.
 */
export function easeProgress(
  shown: number,
  target: number,
  dt: number,
): number {
  const step = Math.min(dt, MAX_STEP);
  const next = shown + (target - shown) * (1 - Math.exp(-step / SMOOTHING));
  return Math.abs(target - next) < REST ? target : next;
}

/** A placeholder's scale while at most half of it is on screen. */
export const OUT_SCALE = 0.5;

/** Corner radius of the video on screen, in px, whatever its scale. */
export const CORNER_RADIUS = 5;

/** How a placeholder moves as it comes into view, besides its morph. */
export interface LookSettings {
  /** Eases the placeholder's scale as it scrolls into view. */
  scaleEasing: EasingName;
  /**
   * The shadow's opacity at full size and when shrunk. It moves between
   * the two as the placeholder scales, with its distance, so a darker
   * shadow when shrunk makes it seem closer to the placeholder, as real
   * shadows darken nearer the object casting them.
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
  /**
   * How much the shadow is stretched vertically when shrunk, away from the
   * light; 1 leaves it unstretched. It eases back to 1 as the placeholder
   * scales up, so the shadow spreads as the placeholder moves away from the
   * light.
   */
  outShadowStretch: number;
}

/**
 * How a placeholder looks at `progress` (0 full size, 1 shrunk), given its
 * morph's `furthest` and `coverScale` (see `morphFrame`) and the
 * `direction` its shadow falls in: its eased `lift` (0 shrunk to 1 full
 * size), scale, the video's corner radius, and the shadow's opacity,
 * transform and transform origin. Shared by the reveal prototype and the
 * prototypes built from it, so they move the same way.
 */
export function revealLook(
  progress: number,
  { coverScale }: { coverScale: number },
  [dx, dy]: Point,
  settings: LookSettings,
) {
  // Eased from shrunk (0) to full size (1), the reverse of `progress`.
  const lift = easings[settings.scaleEasing](1 - progress);
  const scale = OUT_SCALE + (1 - OUT_SCALE) * lift;
  const shadowShift =
    settings.outShadowDistance +
    (settings.shadowDistance - settings.outShadowDistance) * lift;
  const shadowOpacity =
    settings.outShadowOpacity +
    (settings.shadowOpacity - settings.outShadowOpacity) * lift;
  const shadowStretch =
    settings.outShadowStretch + (1 - settings.outShadowStretch) * lift;
  return {
    lift,
    scale,
    // Both the placeholder's and the cover scale shrink the radius, so
    // undo them.
    cornerRadius: CORNER_RADIUS / (coverScale * scale),
    shadowOpacity,
    shadowTransform: `translate(${dx * shadowShift}px, ${dy * shadowShift}px) scaleY(${shadowStretch})`,
    // Stretch from the edge nearest the light: the top when the shadow
    // falls straight down, the bottom when straight up, and in between
    // otherwise, so the anchor slides rather than jumps as the placeholder
    // passes the light.
    shadowOrigin: `50% ${50 * (1 - dy)}%`,
  };
}
