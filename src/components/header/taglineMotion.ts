import React from "react";

import type { EasingName } from "@/components/motion/easings";
import { easings } from "@/components/motion/easings";
import { scale, type Point } from "@/components/motion/morph";
import { toPathData, translate } from "@/components/motion/stretch";

import { offset, stretchWord, type Glyph } from "./stretchWord";
import { useTimeline, type Timeline } from "./useTimeline";
import { staggerSpan, type WordMotion } from "./WordMotion";

/**
 * The tagline's words and motion. The project titles rise with the same
 * motion.
 */

export const WORDS = ["Quality,", "Creative", "Software."];
// The lines that rise into place; the first is always shown.
export const RISES = [false, true, true];
// Layout units per em. Paths are rounded to 0.01 units, so this keeps the
// outlines precise.
export const EM = 100;

/** How the tagline is sized, placed and animated, independently of the logo. */
export interface TaglineSettings {
  /** The largest font size, in rem. Narrow windows shrink it. */
  fontSize: number;
  /** Distance between baselines, as a multiple of the font size. */
  lineHeight: number;
  /**
   * How much of the first line shows in the first screen, in ems of the
   * font size, down from the tops of the letters.
   */
  peek: number;
  /** How long each rising line, or each letter of a split one, takes. */
  seconds: number;
  pointDuration: number;
  easing: EasingName;
  progressEasing: EasingName;
  /** How each rising line splits and staggers. */
  motion: WordMotion;
  /** Draw white with a difference blend, inverting what's behind it. */
  difference: boolean;
}

/**
 * How a line rises and stretches into place, without its size or blend:
 * what the project titles keep, as they rise like the tagline.
 */
export type RiseSettings = Pick<
  TaglineSettings,
  "seconds" | "pointDuration" | "easing" | "progressEasing" | "motion"
>;

export const DEFAULT_TAGLINE: TaglineSettings = {
  fontSize: 7.5,
  lineHeight: 1,
  // "Quality," is about 0.94em from the tops of its letters to the bottoms
  // of its descenders, so this shows about 40% of it.
  peek: 0.575,
  seconds: 0.6,
  pointDuration: 0.3,
  easing: "easeInOutCubic",
  progressEasing: "linear",
  motion: {
    split: "word",
    stagger: 0,
    staggerEasing: "linear",
    reverse: false,
  },
  difference: false,
};

/**
 * Draws one line's letters as it rises into its slot, one slot height
 * (`slot`) tall. The caller renders the line's paths at rest, from
 * `glyphs`, in `svg`; this writes each frame's path data straight into
 * them, outside React, so a rise doesn't render through React on every
 * frame. A rising line waits a slot below, so the slot's clip hides it, and
 * plays up when `watch` is in view, and back down when `watch` drops below
 * the bottom of the window. Leaving through the top leaves it in place. A
 * line that doesn't rise is always at home.
 *
 * `watch` is usually the slot, and "in view" means `threshold` of it is:
 * all of it by default, allowing for sub-pixel edges.
 *
 * `angle` is the direction the line travels into place, in degrees, y
 * down: up (270) by default, waiting `slot` back from it.
 *
 * `waitScale` shrinks the waiting letters about where they wait,
 * `waitAt`, in the glyphs' units; they grow back to full size as they
 * stretch into place. Returns the rise's timeline, for anything that
 * moves with it.
 */
export function useRisingLine({
  watch,
  svg,
  glyphs,
  slot,
  rises,
  settings,
  threshold = 0.99,
  angle = 270,
  waitScale = 1,
  waitAt = [0, 0],
}: {
  /** The element whose place on screen plays the rise: usually the slot. */
  watch: React.RefObject<Element | null>;
  /**
   * The SVG whose paths, one per glyph in order, are drawn: rendered at
   * rest, with `glyphs`, and written to here on every frame.
   */
  svg: React.RefObject<SVGSVGElement | null>;
  glyphs: Glyph[];
  slot: number;
  rises: boolean;
  settings: RiseSettings;
  threshold?: number;
  angle?: number;
  waitScale?: number;
  waitAt?: Point;
}): Timeline {
  const timeline = useTimeline(riseSeconds(settings));
  const { play } = timeline;

  React.useEffect(() => {
    const element = watch.current;
    if (!rises || !element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= threshold) {
          play(1);
        } else if (
          entry.boundingClientRect.bottom >
          (entry.rootBounds?.bottom ?? window.innerHeight)
        ) {
          play(0);
        }
      },
      { threshold: [threshold] },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [watch, rises, play, threshold]);

  useStretchedLine({
    svg,
    glyphs,
    distance: slot,
    active: rises,
    settings,
    timeline,
    angle,
    waitScale,
    waitAt,
  });
  return timeline;
}

/** How long a line's rise takes: until its last piece arrives. */
export function riseSeconds(settings: RiseSettings): number {
  return staggerSpan(settings.motion) + settings.seconds;
}

/**
 * Draws one line's letters as `timeline` stretches them into place, from
 * `distance` back along `angle` (the direction they travel, in degrees, y
 * down) at progress 0 to home, as laid out, at 1. The caller renders the
 * line's paths at rest, from `glyphs`, in `svg`; this writes each frame's
 * path data straight into them, outside React, so a move doesn't render
 * through React on every frame. The timeline should last `riseSeconds`.
 * While not `active` the letters are drawn at rest.
 *
 * `waitScale` shrinks the waiting letters about where they wait,
 * `waitAt`, in the glyphs' units; they grow back to full size as they
 * stretch into place.
 */
export function useStretchedLine({
  svg,
  glyphs,
  distance,
  active,
  settings,
  timeline,
  angle = 270,
  waitScale = 1,
  waitAt = [0, 0],
}: {
  svg: React.RefObject<SVGSVGElement | null>;
  glyphs: Glyph[];
  distance: number;
  active: boolean;
  settings: RiseSettings;
  timeline: Pick<Timeline, "current" | "subscribe">;
  angle?: number;
  waitScale?: number;
  waitAt?: Point;
}): void {
  const length = riseSeconds(settings);
  const { current, subscribe } = timeline;

  // Where the letters rest and wait, as path data, and where they wait,
  // from where they wait, for the stretch, kept while the layout stays the
  // same. Measured from where the letters wait, the stretch's `scale`,
  // which is about the origin, grows them from `waitScale` back to full
  // size exactly as they arrive home.
  const [x, y] = waitAt;
  const places = React.useMemo(() => {
    const home = move(glyphs, -x, -y);
    const waiting = offset(home, angle, distance).map((glyph) => ({
      ...glyph,
      shape: scale(glyph.shape, waitScale, [0, 0]),
    }));
    return {
      home,
      waiting,
      restData: glyphs.map((glyph) => toPathData(glyph.shape)),
      waitingData: move(waiting, x, y).map((glyph) => toPathData(glyph.shape)),
    };
  }, [glyphs, distance, angle, waitScale, x, y]);

  // Draw each frame straight into the paths, outside React, which keeps
  // rendering the letters at rest and never touches them again. Before
  // paint, so the letters are never seen at rest before they wait.
  React.useLayoutEffect(() => {
    const element = svg.current;
    if (!element) return;
    const paths = element.querySelectorAll<SVGPathElement>(":scope > path");
    const write = (data: string[]) => {
      paths.forEach((path, i) => path.setAttribute("d", data[i]));
    };
    if (!active) {
      write(places.restData);
      return;
    }
    const draw = (progress: number) => {
      // At either end nothing is stretched: home, as laid out, or waiting.
      if (progress >= 1) return write(places.restData);
      if (progress <= 0) return write(places.waitingData);
      const shown = stretchWord(
        places.waiting,
        places.home,
        settings.motion,
        progress * length,
        settings.seconds,
        {
          angle,
          distance,
          scale: 1 / waitScale,
          pointDuration: settings.pointDuration,
          easing: easings[settings.easing],
          progressEasing: easings[settings.progressEasing],
        },
      );
      write(move(shown, x, y).map((glyph) => toPathData(glyph.shape)));
    };
    draw(current());
    return subscribe(draw);
  }, [
    svg,
    active,
    places,
    settings,
    length,
    angle,
    distance,
    waitScale,
    x,
    y,
    current,
    subscribe,
  ]);
}

/** `glyphs` moved by `dx`, `dy`. */
function move(glyphs: Glyph[], dx: number, dy: number): Glyph[] {
  return glyphs.map((glyph) => ({
    ...glyph,
    shape: translate(glyph.shape, dx, dy),
  }));
}
