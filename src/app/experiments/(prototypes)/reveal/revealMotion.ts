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

/** A placeholder's scale while at most half of it is on screen. */
export const OUT_SCALE = 0.5;
