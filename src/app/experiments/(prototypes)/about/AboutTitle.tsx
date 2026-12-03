"use client";

import React from "react";

import { useEnhanced } from "../../NoJsToggle";
import { parseGlyphs, type TitleLayout } from "../header/pathGlyphs";
import { useRisingLine, type TaglineSettings } from "../header/taglineMotion";
import { toPathData } from "../stretch/stretch";

import styles from "./about.module.scss";

// Layout units per em, as `layoutAboutTitle` lays it out.
const EM = 100;

/**
 * The about section's title as a heading, drawn as Cal Sans letter paths, white with an
 * exclusion blend. The SVG is sized in ems, so it scales with the font size
 * the heading sets. The title is in the heading as hidden text, so assistive
 * tech, search and translation read it as text.
 *
 * Without JavaScript, or with reduced motion, the letters rest in place.
 * Once enhanced, they wait below the title's box, hidden by its clip, and
 * rise into it with `motion`, as the header's tagline lines do, once the
 * box is fully in view, and drop back when it goes below the bottom of the
 * window.
 */
export function AboutTitle({
  title,
  layout,
  motion,
  className,
}: {
  title: string;
  /** The title's letters, laid out on the server (`layoutAboutTitle`). */
  layout: TitleLayout;
  /** The rise; its size and position are ignored. */
  motion: TaglineSettings;
  className?: string;
}) {
  const glyphs = React.useMemo(() => parseGlyphs(layout.glyphs), [layout]);
  // The box runs from the tallest letter, or the cap height if that's
  // higher, to the descender.
  const { width, top, bottom } = layout;
  const height = top + bottom;
  const { enhanced } = useEnhanced();
  // Only read once enhanced, which is never on the server.
  const rises = enhanced && !reducedMotion();
  const ref = React.useRef<SVGSVGElement>(null);
  const shown = useRisingLine(ref, glyphs, height, rises, motion);

  return (
    <h2 className={className ? `${styles.title} ${className}` : styles.title}>
      <span className={styles.visuallyHidden}>{title}</span>
      <svg
        ref={ref}
        viewBox={`0 ${-top} ${width} ${height}`}
        aria-hidden="true"
        // A rising title clips to its box, so it's hidden while it waits.
        data-rises={rises || undefined}
        style={{
          width: `${width / EM}em`,
          aspectRatio: `${width} / ${height}`,
        }}
      >
        {shown.map((glyph, i) => (
          <path key={i} data-char={glyph.char} d={toPathData(glyph.shape)} />
        ))}
      </svg>
    </h2>
  );
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
