import type { Point } from "@/fonts/types";

import type { Easing } from "./easings";

export interface StaggerOptions {
  /** Direction of the sweep in degrees. 0 is right, 90 is down, 180 is left. */
  angle: number;
  /**
   * How much of the timeline (0–1] each point spends moving. Small values
   * spread the points' starts out a lot; 1 moves every point together.
   */
  pointDuration: number;
  /** How each point eases through its own move. */
  easing: Easing;
  /**
   * Eases the whole timeline before it's split between the points, so
   * the points' moves bunch up or spread out over time. An ease-out starts
   * the leading points close together and gives the trailing ones longer.
   * Defaults to linear.
   */
  progressEasing?: Easing;
}

/**
 * Each point's own eased progress (0–1) at overall `progress` (0–1), for a
 * sweep along `angle`: the points that lead in that direction move first and
 * the trailing ones last, each spending `pointDuration` of the timeline on
 * its move. Points are ordered by their position in `timing`.
 */
export function staggeredProgress(
  timing: Point[],
  progress: number,
  { angle, pointDuration, easing, progressEasing }: StaggerOptions,
): number[] {
  const eased = progressEasing ? progressEasing(progress) : progress;

  const radians = (angle * Math.PI) / 180;
  const ux = Math.cos(radians);
  const uy = Math.sin(radians);

  // How far along the direction of travel each point sits.
  const leads = timing.map(([x, y]) => x * ux + y * uy);
  const max = Math.max(...leads);
  const min = Math.min(...leads);
  const span = max - min || 1;

  // The leading point starts at 0 and the trailing point starts just in time
  // to finish at 1.
  const startWindow = 1 - pointDuration;

  return leads.map((lead) => {
    const start = (startWindow * (max - lead)) / span;
    return easing(clamp((eased - start) / pointDuration));
  });
}

function clamp(n: number) {
  return Math.min(1, Math.max(0, n));
}
