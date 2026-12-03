import React from "react";

import { calSans400, layoutText, type FontData } from "@/fonts";

import type { EasingName } from "../../easings";
import { easings } from "../../easings";
import { scale, type Point } from "../morph/morph";
import { shapePoints, translate } from "../stretch/stretch";

import { offset, stretchWord, type Glyph } from "./stretchWord";
import { useTimeline } from "./useTimeline";
import { staggerSpan, type WordMotion } from "./WordMotion";

/**
 * The tagline's words and motion, shared by the intro and home prototypes
 * so they lay out and animate it the same way.
 */

export const WORDS = ["Quality,", "Creative", "Software."];
// The lines that rise into place; the first is always shown.
export const RISES = [false, true, true];
const FONT: FontData = calSans400;
// Layout units per em. Paths are rounded to 0.01 units, so this keeps the
// outlines precise.
export const EM = 100;

/** How the tagline is sized, placed and animated, independently of the logo. */
export interface TaglineSettings {
  /** Font size in CSS px. */
  fontSize: number;
  /** Distance between baselines, as a multiple of the font size. */
  lineHeight: number;
  /** Distance from the top of the page to the tops of the letters, in vh. */
  top: number;
  /**
   * The home prototype's position instead of `top`: how much of the first
   * line shows in the first screen, in ems of the font size, down from the
   * tops of the letters.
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

export const DEFAULT_TAGLINE: TaglineSettings = {
  fontSize: 120,
  lineHeight: 1,
  top: 65,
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
 * Each word laid out on its own baseline at `EM` units per em, with its
 * width, and how far the tallest letter reaches above the baseline, so
 * every slot starts at the tops of the letters.
 */
export function layoutLines() {
  const lines = WORDS.map((word) => {
    const laid = layoutText(FONT, word, { size: EM });
    return { glyphs: laid.glyphs, width: laid.width };
  });
  const ys = lines.flatMap((line) =>
    line.glyphs.flatMap((glyph) => shapePoints(glyph.shape).map(([, y]) => y)),
  );
  return { lines, ascent: -Math.min(...ys) };
}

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
  settings: TaglineSettings,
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

  if (!rises) return glyphs;
  // Measured from where the letters wait, the stretch's `scale`, which is
  // about the origin, grows them from `waitScale` back to full size
  // exactly as they arrive home.
  const [x, y] = waitAt;
  const home = move(glyphs, -x, -y);
  const waiting = offset(home, angle, slot).map((glyph) => ({
    ...glyph,
    shape: scale(glyph.shape, waitScale, [0, 0]),
  }));
  const shown = stretchWord(
    waiting,
    home,
    settings.motion,
    timeline.progress * length,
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
