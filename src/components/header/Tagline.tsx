"use client";

import React from "react";

import { EasingSelect } from "@/components/panel/EasingSelect";
import { Range } from "@/components/panel/Range";
import { toPathData } from "@/components/motion/stretch";

import { parseGlyphs, type TaglineLayout } from "./pathGlyphs";
import type { Glyph } from "./stretchWord";
import {
  EM,
  RISES,
  useRisingLine,
  WORDS,
  type RiseSettings,
  type TaglineSettings,
} from "./taglineMotion";
import { WordMotionControls } from "./WordMotion";

import styles from "./header.module.scss";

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
 * comes fully into view, with the preset's tagline motion; with reduced
 * motion they stay at rest.
 */
export function Tagline({
  layout,
  settings,
  enhanced,
  className,
}: {
  /** Its lines, laid out on the server (`layoutTagline`). */
  layout: TaglineLayout;
  /** The motion, from the preset. The page's CSS sizes and places it. */
  settings: TaglineSettings;
  enhanced: boolean;
  className?: string;
}) {
  const lines = React.useMemo(
    () =>
      layout.lines.map((line) => ({
        width: line.width,
        glyphs: parseGlyphs(line.glyphs),
      })),
    [layout],
  );
  const { ascent } = layout;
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
  // Rendered at rest; the rise draws into the paths itself.
  useRisingLine({ watch: ref, svg: ref, glyphs, slot, rises, settings });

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
      {glyphs.map((glyph, j) => (
        <path key={j} data-char={glyph.char} d={toPathData(glyph.shape)} />
      ))}
    </svg>
  );
}

/**
 * The rising lines' timing and stagger, for the settings panel. `legend`
 * names the text that rises, for the split and stagger controls.
 */
export function TaglineMotionControls<T extends RiseSettings>({
  settings,
  onChange,
  legend = "Creative / Software.",
}: {
  settings: T;
  onChange: (settings: T) => void;
  legend?: string;
}) {
  const set = <K extends keyof RiseSettings>(key: K, v: T[K]) =>
    onChange({ ...settings, [key]: v });

  return (
    <>
      <EasingSelect
        label="Progress easing"
        value={settings.progressEasing}
        onChange={(v) => set("progressEasing", v)}
      />
      <Range
        label="Point duration"
        unit="fraction"
        value={settings.pointDuration}
        min={0.05}
        max={1}
        step={0.01}
        onChange={(v) => set("pointDuration", v)}
      />
      <Range
        label="Play length"
        unit="seconds"
        value={settings.seconds}
        min={0.25}
        max={10}
        step={0.05}
        onChange={(v) => set("seconds", v)}
      />
      <EasingSelect
        label="Point easing"
        value={settings.easing}
        onChange={(v) => set("easing", v)}
      />
      <WordMotionControls
        legend={legend}
        value={settings.motion}
        onChange={(v) => set("motion", v)}
      />
    </>
  );
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
