import { parsePathData } from "@/components/motion/stretch";

import type { Glyph } from "./stretchWord";

/**
 * Text laid out on the server (see `calSansLayout`), so client components
 * can draw and move it without the font's data in the browser's
 * JavaScript.
 */

/** A letter as SVG path data. */
export interface PathGlyph {
  char: string;
  d: string;
}

/** Text on a baseline at y = 0, at `EM` units per em. */
export interface TextLayout {
  glyphs: PathGlyph[];
  width: number;
}

/**
 * The tagline's words, one per line, and how far the tallest letter
 * reaches above the baseline, so every line's slot starts at the tops of
 * the letters.
 */
export interface TaglineLayout {
  lines: TextLayout[];
  ascent: number;
}

/**
 * A project's name, with how far the font's cap height reaches above the
 * baseline and its descender below it, so every title is the same height.
 */
export interface TitleLayout extends TextLayout {
  top: number;
  bottom: number;
}

/** The homepage's corner navigation: its two words. */
export interface NavLayout {
  about: TitleLayout;
  work: TitleLayout;
}

/** `glyphs`' outlines, back from their path data. */
export function parseGlyphs(glyphs: PathGlyph[]): Glyph[] {
  return glyphs.map(({ char, d }) => ({ char, shape: parsePathData(d) }));
}
