import React from "react";

import { calSans400, layoutText, type FontData } from "@/fonts";

import { Range } from "../Range";
import { shapePoints, toPathData, translate } from "../stretch/stretch";

import styles from "./intro.module.scss";

const WORDS = ["Quality,", "Creative", "Software."];
const FONT: FontData = calSans400;
// Layout units per em. Paths are rounded to 0.01 units, so this keeps the
// outlines precise.
const EM = 100;

/** How the tagline is sized and placed, independently of the logo. */
export interface TaglineSettings {
  /** Font size in CSS px. */
  fontSize: number;
  /** Distance between baselines, as a multiple of the font size. */
  lineHeight: number;
  /** Distance from the top of the page to the tops of the letters, in vh. */
  top: number;
}

export const DEFAULT_TAGLINE: TaglineSettings = {
  fontSize: 120,
  lineHeight: 1,
  top: 65,
};

/**
 * "Quality, Creative Software." stacked and centred, drawn as letter paths in
 * the page's normal flow, so it scrolls with the page and pushes later
 * content down.
 */
export function Tagline({ settings }: { settings: TaglineSettings }) {
  const { lines, viewBox, width, height } = React.useMemo(
    () => layoutLines(settings.lineHeight),
    [settings.lineHeight],
  );

  return (
    <svg
      className={styles.tagline}
      viewBox={viewBox}
      role="img"
      aria-label={WORDS.join(" ")}
      style={{
        marginTop: `${settings.top}vh`,
        fontSize: `${settings.fontSize}px`,
        // In ems, so the tagline scales with its font size.
        width: `${width / EM}em`,
        height: `${height / EM}em`,
      }}
    >
      {lines.map((line, i) => (
        <g key={i} data-word={WORDS[i]}>
          {line.map((glyph, j) => (
            <path key={j} data-char={glyph.char} d={toPathData(glyph.shape)} />
          ))}
        </g>
      ))}
    </svg>
  );
}

/**
 * The words laid out one per line at `EM` units per em, each centred on the
 * widest, with `lineHeight` ems between baselines. The viewBox is cropped
 * to the ink, so the gap above it is measured from the tops of the letters.
 */
function layoutLines(lineHeight: number) {
  const laid = WORDS.map((word) => layoutText(FONT, word, { size: EM }));
  const widest = Math.max(...laid.map((line) => line.width));
  const lines = laid.map((line, i) => {
    const dx = (widest - line.width) / 2;
    const dy = i * lineHeight * EM;
    return line.glyphs.map((glyph) => ({
      char: glyph.char,
      shape: translate(glyph.shape, dx, dy),
    }));
  });

  const ys = lines
    .flat()
    .flatMap((glyph) => shapePoints(glyph.shape).map(([, y]) => y));
  const top = Math.min(...ys);
  const height = Math.max(...ys) - top;
  return {
    lines,
    viewBox: `0 ${top} ${widest} ${height}`,
    width: widest,
    height,
  };
}

/** A collapsible group of the tagline's settings, for the settings panel. */
export function TaglineControls({
  settings,
  onChange,
}: {
  settings: TaglineSettings;
  onChange: (settings: TaglineSettings) => void;
}) {
  const set = (key: keyof TaglineSettings, v: number) =>
    onChange({ ...settings, [key]: v });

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
      </div>
    </details>
  );
}
