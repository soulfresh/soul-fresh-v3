"use client";

import React from "react";

import { toPathData } from "@/app/experiments/stretch/stretch";
import { logos, placeLogo, type PlacedGlyph } from "@/logos";

import styles from "./intro.module.scss";

/** Space around the logo in the viewBox, as a fraction of its larger side. */
const PADDING = 0.5;

/**
 * Prototype of the intro: one saved logo drawn from its glyph shapes,
 * filling the window. Click it to cycle through the saved logos.
 */
export function IntroPrototype() {
  const [index, setIndex] = React.useState(0);
  const logo = logos.logos[index];
  // logos.json is built from saved.json, which can be emptied.
  if (!logo) {
    return (
      <p>
        No saved logos. Save a combination in the logo experiment, then run{" "}
        <code>yarn cli fonts</code>.
      </p>
    );
  }
  const placed = placeLogo(logo);

  const next = () => setIndex((i) => (i + 1) % logos.logos.length);

  // The viewBox follows the logo's own bounds, so every logo fills the same
  // stage however large its saved pixel size was.
  const { x1, y1, x2, y2 } = placed.bounds;
  const pad = Math.max(x2 - x1, y2 - y1) * PADDING;
  const viewBox = [x1 - pad, y1 - pad, x2 - x1 + pad * 2, y2 - y1 + pad * 2]
    .map((n) => n.toFixed(2))
    .join(" ");

  return (
    <svg
      className={styles.logo}
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      role="button"
      tabIndex={0}
      aria-label={`${logo.words.soul.fontKey} + ${logo.words.fresh.fontKey}: show next logo`}
      onClick={next}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          next();
        }
      }}
    >
      <Word name="soul" glyphs={placed.soul} />
      <Word name="fresh" glyphs={placed.fresh} />
    </svg>
  );
}

/** One word as a group of letter paths, so each can be animated alone. */
function Word({ name, glyphs }: { name: string; glyphs: PlacedGlyph[] }) {
  return (
    <g data-word={name}>
      {glyphs.map((glyph, i) => (
        <path key={i} data-char={glyph.char} d={toPathData(glyph.shape)} />
      ))}
    </g>
  );
}
