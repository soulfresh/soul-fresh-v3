// A build error if a client component imports this, which would put the
// font's data in the browser's JavaScript.
import "server-only";

import { calSans400, layoutText } from "@/fonts";

import { shapePoints, toPathData } from "../stretch/stretch";

import type { TaglineLayout, TextLayout, TitleLayout } from "./pathGlyphs";
import { EM, WORDS } from "./taglineMotion";

const FONT = calSans400;

/** `text` in Cal Sans, as path data (see `pathGlyphs`). */
function layoutCalSans(text: string): TextLayout {
  const laid = layoutText(FONT, text, { size: EM });
  return {
    glyphs: laid.glyphs.map((g) => ({ char: g.char, d: toPathData(g.shape) })),
    width: laid.width,
  };
}

/** The tagline's lines, for `Tagline`. */
export function layoutTagline(): TaglineLayout {
  const ys = WORDS.flatMap((word) =>
    layoutText(FONT, word, { size: EM }).glyphs.flatMap((glyph) =>
      shapePoints(glyph.shape).map(([, y]) => y),
    ),
  );
  return { lines: WORDS.map(layoutCalSans), ascent: -Math.min(...ys) };
}

/** A project's name, for `ProjectTitle`. */
export function layoutTitle(name: string): TitleLayout {
  const text = layoutCalSans(name);
  return {
    ...text,
    width: Math.round(text.width * 100) / 100,
    // Font data is y down, so the descender is below the baseline already.
    top: (FONT.capHeight / FONT.unitsPerEm) * EM,
    bottom: (FONT.descender / FONT.unitsPerEm) * EM,
  };
}
