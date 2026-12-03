"use client";

import React from "react";

import { toPathData } from "../stretch/stretch";
import type { Glyph } from "../intro/stretchWord";
import {
  EM,
  layoutLines,
  RISES,
  useRisingLine,
  WORDS,
  type TaglineSettings,
} from "../intro/taglineMotion";

import styles from "./home.module.scss";

/** Distance between baselines, as a multiple of the font size. */
const LINE_HEIGHT = 1;

/**
 * "Quality, Creative Software." stacked and centred, drawn as letter paths.
 * Each line is its own SVG sized in ems, so the tagline scales with the
 * font size its parent sets. The sentence is in the paragraph as hidden
 * text, so assistive tech, search and translation read it as text,
 * whatever the drawn lines are doing.
 *
 * Without JavaScript every line shows at rest. Once `enhanced`, "Creative"
 * and "Software." wait below their slots and rise into place as each slot
 * comes fully into view, as the intro prototype moves them; with reduced
 * motion they stay at rest.
 */
export function Tagline({
  settings,
  enhanced,
  className,
}: {
  /** The motion, from the preset. The page's CSS sizes and places it. */
  settings: TaglineSettings;
  enhanced: boolean;
  className?: string;
}) {
  const { lines, ascent } = React.useMemo(() => layoutLines(), []);
  // Only read once enhanced, which is never on the server.
  const rise = enhanced && !reducedMotion();

  return (
    <p className={className}>
      <span className={styles.visuallyHidden}>{WORDS.join(" ")}</span>
      {lines.map((line, i) => (
        <TaglineLine
          key={i}
          word={WORDS[i]}
          glyphs={line.glyphs}
          width={line.width}
          ascent={ascent}
          rises={rise && RISES[i]}
          settings={settings}
        />
      ))}
    </p>
  );
}

/** One line in its slot, rising into it if `rises`. */
function TaglineLine({
  word,
  glyphs,
  width,
  ascent,
  rises,
  settings,
}: {
  word: string;
  /** Laid out on a baseline at y = 0. */
  glyphs: Glyph[];
  width: number;
  /** How far above the baseline the slot starts. */
  ascent: number;
  rises: boolean;
  settings: TaglineSettings;
}) {
  const ref = React.useRef<SVGSVGElement>(null);
  const slot = LINE_HEIGHT * EM;
  const shown = useRisingLine(ref, glyphs, slot, rises, settings);

  return (
    <svg
      ref={ref}
      className={styles.taglineLine}
      viewBox={`0 ${-ascent} ${width} ${slot}`}
      data-word={word}
      aria-hidden="true"
      // A rising line clips to its slot, so it's hidden while it waits.
      data-rises={rises || undefined}
      style={{ width: `${width / EM}em`, height: `${slot / EM}em` }}
    >
      {shown.map((glyph, j) => (
        <path key={j} data-char={glyph.char} d={toPathData(glyph.shape)} />
      ))}
    </svg>
  );
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
