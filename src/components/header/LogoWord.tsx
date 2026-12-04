import type { Bounds } from "@/fonts/types";
import type { PlacedGlyph } from "../../logos";

import { toPathData } from "@/components/motion/stretch";

/** One word as a group of letter paths, so each can be animated alone. */
export function Word({
  name,
  glyphs,
}: {
  name: string;
  glyphs: PlacedGlyph[];
}) {
  return (
    <g data-word={name}>
      {glyphs.map((glyph, i) => (
        <path key={i} data-char={glyph.char} d={toPathData(glyph.shape)} />
      ))}
    </g>
  );
}

/** The id of the group in `LogoSprite` that draws a logo's letters. */
export const spriteId = (id: string) => `logo-${id}`;

/** A viewBox fitted tightly to a logo's letters. */
export function logoViewBox({ x1, y1, x2, y2 }: Bounds) {
  return [x1, y1, x2 - x1, y2 - y1].map((n) => n.toFixed(2)).join(" ");
}
