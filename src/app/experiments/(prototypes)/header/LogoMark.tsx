import type React from "react";

import { placeLogo, type Logo, type PlacedGlyph } from "@/logos";

import { toPathData } from "../stretch/stretch";

/**
 * A saved logo drawn from its glyph shapes, with its viewBox fitted tightly
 * to the letters. It has no size of its own: CSS sets one side and the
 * viewBox gives the other.
 */
export function LogoMark({
  logo,
  className,
  title,
  ref,
}: {
  logo: Logo;
  className?: string;
  ref?: React.Ref<SVGSVGElement>;
  /** Names the logo for assistive tech; without one it's hidden. */
  title?: string;
}) {
  const placed = placeLogo(logo);
  const { x1, y1, x2, y2 } = placed.bounds;
  const viewBox = [x1, y1, x2 - x1, y2 - y1].map((n) => n.toFixed(2)).join(" ");

  return (
    <svg
      ref={ref}
      className={className}
      viewBox={viewBox}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <Word name="soul" glyphs={placed.soul} />
      <Word name="fresh" glyphs={placed.fresh} />
    </svg>
  );
}

/** One word as a group of letter paths, so each can be animated alone. */
export function Word({ name, glyphs }: { name: string; glyphs: PlacedGlyph[] }) {
  return (
    <g data-word={name}>
      {glyphs.map((glyph, i) => (
        <path key={i} data-char={glyph.char} d={toPathData(glyph.shape)} />
      ))}
    </g>
  );
}
