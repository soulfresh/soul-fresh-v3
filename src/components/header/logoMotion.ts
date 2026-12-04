import type { Bounds } from "@/fonts/types";
import type { PlacedLogo } from "../../logos";

import { shapePoints } from "@/components/motion/stretch";

import { phaseSeconds, phaseStagger, type PhaseSettings } from "./PhaseControls";
import { offset, stretchWord, type Glyph } from "./stretchWord";

/**
 * The logo's motion. Everything is in logo coordinates; the large logo
 * works out where the window's edges and the corner are in them.
 */

/** A box in logo coordinates, by its top-left corner and height. */
export interface Target {
  x: number;
  y: number;
  height: number;
}

/** The stretch that moves the logo from home to the corner. */
export interface CornerStretch {
  scale: number;
  angle: number;
  distance: number;
}

/** Where the logo enters from and where it goes. */
export interface LogoGeometry {
  /** How far "Soul" starts left of home, just past the window's left edge. */
  soulDistance: number;
  /** How far "Fresh" starts below home, just past the window's bottom edge. */
  freshDistance: number;
  corner: CornerStretch;
}

/** Each phase's timing and how far through it the logo is, 0–1. */
export interface LogoProgress {
  entrance: PhaseSettings;
  corner: PhaseSettings;
  entranceProgress: number;
  cornerProgress: number;
}

/**
 * The stretch that moves the logo from home to `target`: each point `p`
 * goes to `p * scale` moved `distance` along `angle`, so the logo's
 * top-left lands on the target's at its height.
 *
 * The stretch scales around the logo's origin, so `angle` is the direction
 * of that move, not of the line between the logo's two positions.
 */
export function cornerTransform(bounds: Bounds, target: Target): CornerStretch {
  const scale = target.height / (bounds.y2 - bounds.y1);
  const dx = target.x - bounds.x1 * scale;
  const dy = target.y - bounds.y1 * scale;
  return {
    scale,
    angle: (Math.atan2(dy, dx) * 180) / Math.PI,
    distance: Math.hypot(dx, dy),
  };
}

/**
 * How far each word starts from home so it's just out of the window:
 * "Soul" past `windowLeft`, "Fresh" past `windowBottom`.
 */
export function entranceDistances(
  placed: PlacedLogo,
  windowLeft: number,
  windowBottom: number,
): Pick<LogoGeometry, "soulDistance" | "freshDistance"> {
  const soulPoints = placed.soul.flatMap((glyph) => shapePoints(glyph.shape));
  const freshPoints = placed.fresh.flatMap((glyph) => shapePoints(glyph.shape));
  return {
    soulDistance: Math.max(...soulPoints.map(([x]) => x)) - windowLeft,
    freshDistance: windowBottom - Math.min(...freshPoints.map(([, y]) => y)),
  };
}

/**
 * Each word's letters at a point in the two phases: the entrance stretches
 * each word in from offscreen to home ("Fresh" starting `freshDelay` after
 * "Soul"), and the corner move stretches them on from wherever the
 * entrance has them.
 *
 * A phase that's over (the entrance at 1) or not begun (the corner move at
 * 0) leaves the letters where they are, so it's skipped rather than
 * stretched by nothing: the frame is computed on every animation frame of
 * either move, and at rest.
 */
export function logoFrame(
  placed: PlacedLogo,
  { entrance, corner, entranceProgress, cornerProgress }: LogoProgress,
  geometry: LogoGeometry,
): { soul: Glyph[]; fresh: Glyph[] } {
  const { soulDistance, freshDistance } = geometry;

  let soulIn = placed.soul;
  let freshIn = placed.fresh;
  if (entranceProgress < 1) {
    const entranceElapsed = entranceProgress * phaseSeconds(entrance);
    const entranceStagger = phaseStagger(entrance);
    soulIn = stretchWord(
      offset(placed.soul, 0, soulDistance),
      placed.soul,
      entrance.soul,
      entranceElapsed,
      entrance.seconds,
      { ...entranceStagger, angle: 0, distance: soulDistance },
    );
    freshIn = stretchWord(
      offset(placed.fresh, 270, freshDistance),
      placed.fresh,
      entrance.fresh,
      entranceElapsed - entrance.freshDelay,
      entrance.seconds,
      { ...entranceStagger, angle: 270, distance: freshDistance },
    );
  }
  if (cornerProgress <= 0) return { soul: soulIn, fresh: freshIn };

  const toCorner = { ...phaseStagger(corner), ...geometry.corner };
  const cornerElapsed = cornerProgress * phaseSeconds(corner);
  return {
    soul: stretchWord(
      soulIn,
      placed.soul,
      corner.soul,
      cornerElapsed,
      corner.seconds,
      toCorner,
    ),
    fresh: stretchWord(
      freshIn,
      placed.fresh,
      corner.fresh,
      cornerElapsed - corner.freshDelay,
      corner.seconds,
      toCorner,
    ),
  };
}
