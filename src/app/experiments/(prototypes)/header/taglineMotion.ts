import React from "react";

import type { EasingName } from "../../easings";
import { easings } from "../../easings";
import { scale, type Point } from "../morph/morph";
import { translate } from "../stretch/stretch";

import { offset, stretchWord, type Glyph } from "./stretchWord";
import { useTimeline } from "./useTimeline";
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
 * One line's letters as it rises into its slot, one slot height (`slot`)
 * tall. A rising line waits a slot below, so the slot's clip hides it, and
 * plays up when `ref` is in view, and back down when `ref` drops below the
 * bottom of the window. Leaving through the top leaves it in place. A line
 * that doesn't rise is always at home.
 *
 * `ref` is usually the slot, and "in view" means `threshold` of it is: all
 * of it by default, allowing for sub-pixel edges.
 *
 * `angle` is the direction the line travels into place, in degrees, y
 * down: up (270) by default, waiting `slot` back from it.
 *
 * `waitScale` shrinks the waiting letters about where they wait,
 * `waitAt`, in the glyphs' units; they grow back to full size as they
 * stretch into place.
 */
export function useRisingLine(
  ref: React.RefObject<Element | null>,
  glyphs: Glyph[],
  slot: number,
  rises: boolean,
  settings: RiseSettings,
  threshold = 0.99,
  angle = 270,
  waitScale = 1,
  waitAt: Point = [0, 0],
): Glyph[] {
  const length = staggerSpan(settings.motion) + settings.seconds;
  const timeline = useTimeline(length);
  const { play } = timeline;

  React.useEffect(() => {
    const element = ref.current;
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
  }, [ref, rises, play, threshold]);

  // Where the letters rest and wait, from where they wait, kept while the
  // layout stays the same, as the line renders on every frame of its rise
  // and whenever its component renders. Measured from where the letters
  // wait, the stretch's `scale`, which is about the origin, grows them from
  // `waitScale` back to full size exactly as they arrive home.
  const [x, y] = waitAt;
  const places = React.useMemo(() => {
    const home = move(glyphs, -x, -y);
    const waiting = offset(home, angle, slot).map((glyph) => ({
      ...glyph,
      shape: scale(glyph.shape, waitScale, [0, 0]),
    }));
    return { home, waiting, waitingShown: move(waiting, x, y) };
  }, [glyphs, slot, angle, waitScale, x, y]);

  if (!rises) return glyphs;
  // At either end nothing is stretched: home, as laid out, or waiting.
  const { progress } = timeline;
  if (progress >= 1) return glyphs;
  if (progress <= 0) return places.waitingShown;
  const shown = stretchWord(
    places.waiting,
    places.home,
    settings.motion,
    progress * length,
    settings.seconds,
    {
      angle,
      distance: slot,
      scale: 1 / waitScale,
      pointDuration: settings.pointDuration,
      easing: easings[settings.easing],
      progressEasing: easings[settings.progressEasing],
    },
  );
  return move(shown, x, y);
}

/** `glyphs` moved by `dx`, `dy`. */
function move(glyphs: Glyph[], dx: number, dy: number): Glyph[] {
  return glyphs.map((glyph) => ({
    ...glyph,
    shape: translate(glyph.shape, dx, dy),
  }));
}
