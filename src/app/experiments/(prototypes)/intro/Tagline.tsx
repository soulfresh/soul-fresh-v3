import React from "react";

import { EasingSelect } from "../../EasingSelect";
import { PanelSection } from "../../PanelSection";
import { Range } from "../../Range";
import { toPathData } from "../stretch/stretch";

import type { Glyph } from "./stretchWord";
import {
  EM,
  layoutLines,
  RISES,
  useRisingLine,
  WORDS,
  type TaglineSettings,
} from "./taglineMotion";
import { WordMotionControls } from "./WordMotion";

import styles from "./intro.module.scss";

export { DEFAULT_TAGLINE, type TaglineSettings } from "./taglineMotion";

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
  const shown = useRisingLine(ref, glyphs, slot, rises, settings);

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
    <PanelSection title="Tagline">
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
      <TaglineMotionControls settings={settings} onChange={onChange} />
    </PanelSection>
  );
}

/** The rising lines' timing and stagger, for the settings panel. */
export function TaglineMotionControls({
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
        legend="Creative / Software."
        value={settings.motion}
        onChange={(v) => set("motion", v)}
      />
    </>
  );
}
