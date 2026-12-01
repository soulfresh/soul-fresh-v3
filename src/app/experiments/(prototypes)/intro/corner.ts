import type { Bounds } from "@/fonts/types";

/** A viewBox in logo coordinates. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CornerOptions {
  /** The whole logo, in logo coordinates. */
  bounds: Bounds;
  /** The viewBox, fitted to the window with `meet` and centred. */
  box: Box;
  /** The window, in CSS px. */
  window: { width: number; height: number };
  /** The logo's height in the corner, in CSS px. */
  height: number;
  /** The gap from the window's top and left edges, in CSS px. */
  margin: number;
}

/**
 * The stretch that moves the logo from its home in the middle of the window
 * to the top-left corner: each point `p` goes to `p * scale` moved
 * `distance` along `angle`, so the logo's top-left lands `margin` in from
 * the corner at `height` tall.
 *
 * The stretch scales around the logo's origin, so `angle` is the direction
 * of that move, not of the line between the logo's two positions.
 */
export function cornerTransform({
  bounds,
  box,
  window,
  height,
  margin,
}: CornerOptions): { scale: number; angle: number; distance: number } {
  // CSS px per logo unit, as the SVG's `meet` fits the viewBox.
  const fit = Math.min(window.width / box.width, window.height / box.height);
  const scale = height / ((bounds.y2 - bounds.y1) * fit);
  // The corner's top-left in logo coordinates.
  const targetX = (margin - window.width / 2) / fit + box.x + box.width / 2;
  const targetY = (margin - window.height / 2) / fit + box.y + box.height / 2;
  const dx = targetX - bounds.x1 * scale;
  const dy = targetY - bounds.y1 * scale;
  return {
    scale,
    angle: (Math.atan2(dy, dx) * 180) / Math.PI,
    distance: Math.hypot(dx, dy),
  };
}
