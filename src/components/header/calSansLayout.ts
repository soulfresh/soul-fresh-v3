// A build error if a client component imports this, which would put the
// font's data in the browser's JavaScript.
import "server-only";

import { calSans400, layoutText } from "@/fonts";

import { shapePoints, toPathData } from "@/components/motion/stretch";

import type {
  NavLayout,
  TaglineLayout,
  TextLayout,
  TitleLayout,
} from "./pathGlyphs";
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

/** How far the tallest letter of `words` reaches above the baseline. */
function ascent(words: string[]): number {
  const ys = words.flatMap((word) =>
    layoutText(FONT, word, { size: EM }).glyphs.flatMap((glyph) =>
      shapePoints(glyph.shape).map(([, y]) => y),
    ),
  );
  return -Math.min(...ys);
}

/** The tagline's lines, for `Tagline`. */
export function layoutTagline(): TaglineLayout {
  return { lines: WORDS.map(layoutCalSans), ascent: ascent(WORDS) };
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

/**
 * The about section's title, for `AboutTitle`: as `layoutTitle`, but its
 * box reaches up to the tallest letter where that's above the cap height,
 * like the dot of an "i", so the rise's clip doesn't cut it off.
 */
export function layoutAboutTitle(text: string): TitleLayout {
  const title = layoutTitle(text);
  return { ...title, top: Math.max(title.top, ascent([text])) };
}

/**
 * The homepage's corner navigation, for `AboutNav`: "ABOUT" and "WORK" in
 * capitals, boxed from the cap height to the baseline, as capitals have no
 * descenders, so the box is just the letters.
 */
export function layoutNav(): NavLayout {
  const caps = (text: string): TitleLayout => ({
    ...layoutTitle(text),
    bottom: 0,
  });
  return { about: caps("ABOUT"), work: caps("WORK") };
}
