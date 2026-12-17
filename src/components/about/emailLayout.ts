// A build error if a client component imports this, which would put the
// font's data, and the address, in the browser's JavaScript.
import "server-only";

import { layoutText, calSans400 } from "@/fonts";

import { shapePoints, toPathData } from "@/components/motion/stretch";

/** The email address's domain; `data.about.contact` is its user. */
export const EMAIL_DOMAIN = "soul-fresh.com";

// Layout units per em. Paths are rounded to 0.01 units, so this keeps the
// outlines precise.
export const EM = 100;

/**
 * An email address's letters as one SVG path, so the page shows it without
 * it being text a scraper could read. The box fits the letters' outlines.
 */
export interface EmailOutline {
  d: string;
  /** The box's top left, in layout units. */
  x: number;
  y: number;
  width: number;
  height: number;
}

/** `address` in Cal Sans, as the title is, for `EmailCopy`. */
export function layoutEmail(address: string): EmailOutline {
  const { glyphs } = layoutText(calSans400, address, { size: EM });
  const points = glyphs.flatMap((glyph) => shapePoints(glyph.shape));
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const round = (n: number) => Math.round(n * 100) / 100;
  const x = round(Math.min(...xs));
  const y = round(Math.min(...ys));
  return {
    d: glyphs.map((glyph) => toPathData(glyph.shape)).join(" "),
    x,
    y,
    width: round(Math.max(...xs) - x),
    height: round(Math.max(...ys) - y),
  };
}
