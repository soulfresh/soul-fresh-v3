import React from "react";

import { calSans400, layoutText, type FontData } from "@/fonts";

import { EasingSelect } from "../../EasingSelect";
import { easings, type EasingName } from "../../easings";
import { Range } from "../../Range";
import { shapePoints, toPathData } from "../stretch/stretch";

import { offset, stretchWord, type Glyph } from "./stretchWord";
import { useTimeline } from "./useTimeline";
import { staggerSpan, WordMotionControls, type WordMotion } from "./WordMotion";

import styles from "./intro.module.scss";

const WORDS = ["Quality,", "Creative", "Software."];
// The lines that rise into place; the first is always shown.
const RISES = [false, true, true];
const FONT: FontData = calSans400;
// Layout units per em. Paths are rounded to 0.01 units, so this keeps the
// outlines precise.
const EM = 100;

/** How the tagline is sized, placed and animated, independently of the logo. */
export interface TaglineSettings {
  /** Font size in CSS px. */
  fontSize: number;
  /** Distance between baselines, as a multiple of the font size. */
  lineHeight: number;
  /** Distance from the top of the page to the tops of the letters, in vh. */
  top: number;
  /** How long each rising line, or each letter of a split one, takes. */
  seconds: number;
  pointDuration: number;
  easing: EasingName;
  progressEasing: EasingName;
  /** How each rising line splits and staggers. */
  motion: WordMotion;
  /** Draw white with a difference blend, inverting what's behind it. */
  difference: boolean;
}

export const DEFAULT_TAGLINE: TaglineSettings = {
  fontSize: 120,
  lineHeight: 1,
  top: 65,
  seconds: 0.6,
  pointDuration: 0.3,
  easing: "easeInOutCubic",
  progressEasing: "linear",
  motion: {
    split: "word",
    stagger: 0,
    staggerEasing: "linear",
    reverse: false,
  },
  difference: false,
};

/**
 * "Quality, Creative Software." stacked and centred, drawn as letter paths in
 * the page's normal flow, so it scrolls with the page and pushes later
 * content down.
 *
 * Each line is its own SVG, one line-height tall, which clips what it draws.
 * "Creative" and "Software." wait a line-height below their slots, hidden,
 * and stretch up into place once their slot is fully in view.
 */
export function Tagline({ settings }: { settings: TaglineSettings }) {
  const { lines, ascent } = React.useMemo(() => layoutLines(), []);
  const slot = settings.lineHeight * EM;

  return (
    <div
      className={styles.tagline}
      role="img"
      aria-label={WORDS.join(" ")}
      data-inverted={settings.difference || undefined}
      style={{
        marginTop: `${settings.top}vh`,
        fontSize: `${settings.fontSize}px`,
        mixBlendMode: settings.difference ? "difference" : undefined,
      }}
    >
      {lines.map((line, i) => (
        <TaglineLine
          key={i}
          word={WORDS[i]}
          glyphs={line.glyphs}
          width={line.width}
          ascent={ascent}
          slot={slot}
          rises={RISES[i]}
          settings={settings}
        />
      ))}
    </div>
  );
}

interface LineProps {
  word: string;
  /** Laid out on a baseline at y = 0. */
  glyphs: Glyph[];
  width: number;
  /** How far above the baseline the slot starts. */
  ascent: number;
  /** The slot's height, which is also how far a rising line travels. */
  slot: number;
  rises: boolean;
  settings: TaglineSettings;
}

/**
 * One line in its slot. A rising line plays up when the slot is fully in
 * view, and back down when the slot drops below the bottom of the window.
 * Leaving through the top leaves it in place.
 */
function TaglineLine({
  word,
  glyphs,
  width,
  ascent,
  slot,
  rises,
  settings,
}: LineProps) {
  const ref = React.useRef<SVGSVGElement>(null);
  const timeline = useTimeline(staggerSpan(settings.motion) + settings.seconds);
  const { play } = timeline;

  React.useEffect(() => {
    const element = ref.current;
    if (!rises || !element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Allow for sub-pixel edges.
        if (entry.intersectionRatio >= 0.99) {
          play(1);
        } else if (
          entry.boundingClientRect.bottom >
          (entry.rootBounds?.bottom ?? window.innerHeight)
        ) {
          play(0);
        }
      },
      { threshold: [0.99] },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [rises, play]);

  const shown = rises
    ? stretchWord(
        offset(glyphs, 270, slot),
        glyphs,
        settings.motion,
        timeline.progress * (staggerSpan(settings.motion) + settings.seconds),
        settings.seconds,
        {
          angle: 270,
          distance: slot,
          pointDuration: settings.pointDuration,
          easing: easings[settings.easing],
          progressEasing: easings[settings.progressEasing],
        },
      )
    : glyphs;

  return (
    <svg
      ref={ref}
      className={styles.taglineLine}
      viewBox={`0 ${-ascent} ${width} ${slot}`}
      data-word={word}
      aria-hidden="true"
      // Only rising lines clip, so the first line's tail and comma show.
      data-rises={rises || undefined}
      style={{
        // In ems, so the line scales with the tagline's font size.
        width: `${width / EM}em`,
        height: `${slot / EM}em`,
      }}
    >
      {shown.map((glyph, j) => (
        <path key={j} data-char={glyph.char} d={toPathData(glyph.shape)} />
      ))}
    </svg>
  );
}

/**
 * Each word laid out on its own baseline at `EM` units per em, with its
 * width, and how far the tallest letter reaches above the baseline, so
 * every slot starts at the tops of the letters.
 */
function layoutLines() {
  const lines = WORDS.map((word) => {
    const laid = layoutText(FONT, word, { size: EM });
    return { glyphs: laid.glyphs, width: laid.width };
  });
  const ys = lines.flatMap((line) =>
    line.glyphs.flatMap((glyph) => shapePoints(glyph.shape).map(([, y]) => y)),
  );
  return { lines, ascent: -Math.min(...ys) };
}

/** A collapsible group of the tagline's settings, for the settings panel. */
export function TaglineControls({
  settings,
  onChange,
}: {
  settings: TaglineSettings;
  onChange: (settings: TaglineSettings) => void;
}) {
  const set = <K extends keyof TaglineSettings>(
    key: K,
    v: TaglineSettings[K],
  ) => onChange({ ...settings, [key]: v });

  return (
    <details className={styles.phase}>
      <summary>Tagline</summary>
      <div className={styles.phaseBody}>
        <Range
          label="Font size"
          unit="px"
          value={settings.fontSize}
          min={16}
          max={300}
          step={1}
          onChange={(v) => set("fontSize", v)}
        />
        <Range
          label="Line height (of size)"
          unit="times"
          value={settings.lineHeight}
          min={0.6}
          max={2}
          step={0.05}
          onChange={(v) => set("lineHeight", v)}
        />
        <Range
          label="Top"
          unit="vh"
          value={settings.top}
          min={0}
          max={150}
          step={1}
          onChange={(v) => set("top", v)}
        />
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
          legend="Creative / Software."
          value={settings.motion}
          onChange={(v) => set("motion", v)}
        />
      </div>
    </details>
  );
}
