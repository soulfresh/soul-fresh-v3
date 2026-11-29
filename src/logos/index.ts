import { placeShape } from "@/fonts/layout";
import type { Bounds, Shape } from "@/fonts/types";

import data from "./generated/logos.json";
import type { Logo, LogosData, LogoWord } from "./types";

export * from "./types";

/** Every saved logo, from `yarn cli fonts`. */
// JSON imports are typed from their contents; segments are tuples.
export const logos = data as unknown as LogosData;

export interface PlacedGlyph {
  char: string;
  /** Outline scaled and moved into logo coordinates (CSS px). */
  shape: Shape;
}

export interface PlacedLogo {
  bounds: Bounds;
  soul: PlacedGlyph[];
  fresh: PlacedGlyph[];
}

/**
 * Resolve a logo's glyph references into drawable shapes, one per letter,
 * so callers can animate words or individual characters.
 */
export function placeLogo(logo: Logo, source: LogosData = logos): PlacedLogo {
  return {
    bounds: logo.bounds,
    soul: placeWord(logo.words.soul, source),
    fresh: placeWord(logo.words.fresh, source),
  };
}

function placeWord(word: LogoWord, source: LogosData): PlacedGlyph[] {
  const font = source.fonts[word.fontKey];
  if (!font) throw new Error(`logos.json has no font "${word.fontKey}"`);
  const scale = word.size / font.unitsPerEm;
  return word.glyphs.map(({ char, x, y }) => ({
    char,
    shape: placeShape(font.glyphs[char], scale, x, y),
  }));
}
