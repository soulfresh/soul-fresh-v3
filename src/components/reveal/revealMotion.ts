import { easings, type EasingName } from "@/components/motion/easings";
import type { Point } from "@/components/motion/morph";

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

/** Where a placeholder sits relative to the light before it is measured. */
export const UNMEASURED: Point = [1, 0];

/**
 * The element's centre relative to the light, in px, with the light over
 * `light` on the page, as fractions of the viewport; it may sit outside it.
 */
export function fromLight(el: Element, [lightX, lightY]: Point): Point {
  const { left, top, width, height } = el.getBoundingClientRect();
  return [
    left + width / 2 - lightX * window.innerWidth,
    top + height / 2 - lightY * window.innerHeight,
  ];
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
   * the two as the placeholder scales, so a darker shadow when shrunk makes
   * it seem closer to the placeholder, as real shadows darken nearer the
   * object casting them.
   */
  shadowOpacity: number;
  outShadowOpacity: number;
  /** How high the light is above the page, in px. */
  lightHeight: number;
  /**
   * How high the placeholder floats above the page at full size and when
   * shrunk, in px. It moves between the two as the placeholder scales, so
   * a lower height when shrunk makes it seem to sink towards the page as
   * it moves away.
   */
  elevation: number;
  outElevation: number;
}

/**
 * The highest a placeholder floats, as a fraction of the light's height;
 * nearer the light, its shadow would grow without limit.
 */
const MAX_ELEVATION = 0.9;

/**
 * How a flat placeholder `elevation` above the page, parallel to it, casts
 * its shadow from a point light `lightHeight` above the page. The shadow
 * is the placeholder's own shape, `size` times as large, with its centre
 * moved away from the light by `offset` times the placeholder's distance
 * from the light across the page. So the shadow passes smoothly under the
 * placeholder as it passes the light, and falls further from those further
 * from it.
 */
function projection(elevation: number, lightHeight: number) {
  const height = Math.min(elevation, lightHeight * MAX_ELEVATION);
  const below = lightHeight - height;
  return { offset: height / below, size: lightHeight / below };
}

/**
 * How a placeholder looks at `progress` (0 full size, 1 shrunk), given its
 * morph's `coverScale` (see `morphFrame`) and its centre relative to the
 * light (`lightOffset`, see `fromLight`): its eased `lift` (0 shrunk to 1
 * full size), scale, the video's corner radius, and the shadow's opacity
 * and transform, as the light casts it (see `projection`). Shared by the
 * reveal prototype and the prototypes built from it, so they move the
 * same way.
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
  const elevation =
    settings.outElevation + (settings.elevation - settings.outElevation) * lift;
  const { offset, size } = projection(elevation, settings.lightHeight);
  const shadowOpacity =
    settings.outShadowOpacity +
    (settings.shadowOpacity - settings.outShadowOpacity) * lift;
  return {
    lift,
    scale,
    // Both the placeholder's and the cover scale shrink the radius, so
    // undo them.
    cornerRadius: CORNER_RADIUS / (coverScale * scale),
    shadowOpacity,
    // The shadow is inside the placeholder's scale, so undo it to move the
    // shadow as far on screen as the light casts it.
    shadowTransform: `translate(${(dx * offset) / scale}px, ${(dy * offset) / scale}px) scale(${size})`,
  };
}

/**
 * The shadow's transform at rest, as the light casts it with the
 * placeholder at full size and centred in the window, for the server to
 * render. In viewport units, so it needs no measuring.
 */
export function restingShadow({
  lightX,
  lightY,
  lightHeight,
  elevation,
}: Pick<LookSettings, "lightHeight" | "elevation"> & {
  lightX: number;
  lightY: number;
}): string {
  const { offset, size } = projection(elevation, lightHeight);
  return `translate(${(0.5 - lightX) * offset * 100}vw, ${(0.5 - lightY) * offset * 100}vh) scale(${size})`;
}
