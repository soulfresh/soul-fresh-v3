import { stretchShape, translate, type Shape } from "@/components/motion/stretch";

import { pieceStarts, type WordMotion } from "./WordMotion";

/** One letter's outline. */
export interface Glyph {
  char: string;
  shape: Shape;
}

/** `glyphs` moved `distance` back from `angle`, the way they will travel. */
export function offset(
  glyphs: Glyph[],
  angle: number,
  distance: number,
): Glyph[] {
  const radians = (angle * Math.PI) / 180;
  const dx = -Math.cos(radians) * distance;
  const dy = -Math.sin(radians) * distance;
  return glyphs.map((glyph) => ({
    ...glyph,
    shape: translate(glyph.shape, dx, dy),
  }));
}

/**
 * A word's `glyphs` stretched by `options`, `elapsed` seconds after the
 * word starts. Each piece (the whole word, or each letter if `motion`
 * splits it) starts at its staggered time and takes `seconds`, its sweep
 * running across just that piece. Points are timed by where they rest,
 * in `home`, so the sweep is the same wherever they start.
 */
export function stretchWord(
  glyphs: Glyph[],
  home: Glyph[],
  motion: WordMotion,
  elapsed: number,
  seconds: number,
  options: Parameters<typeof stretchShape>[2],
): Glyph[] {
  // Each piece as the indexes of its letters.
  const all = glyphs.map((_, i) => i);
  const pieces = motion.split === "letters" ? all.map((i) => [i]) : [all];
  const starts = pieceStarts(pieces.length, motion);
  return pieces.flatMap((indexes, i) => {
    const shape: Shape = indexes.flatMap((g) => glyphs[g].shape);
    const timing: Shape = indexes.flatMap((g) => home[g].shape);
    const progress = clamp((elapsed - starts[i]) / seconds);
    const stretched = stretchShape(shape, progress, options, timing);
    // Split the piece back into its letters.
    let start = 0;
    return indexes.map((g) => {
      const end = start + glyphs[g].shape.length;
      const letter = stretched.slice(start, end);
      start = end;
      return { ...glyphs[g], shape: letter };
    });
  });
}

export function clamp(n: number) {
  return Math.min(1, Math.max(0, n));
}
