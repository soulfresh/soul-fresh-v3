"use client";

import React from "react";

import {
  archivoBlack400,
  layoutText,
  playfairDisplay700Italic,
  type FontData,
} from "@/fonts";

import {
  easings,
  shapePoints,
  stretchShape,
  toPathData,
  translate,
  type EasingName,
  type Shape,
} from "@/components/motion/stretch";
import { EasingSelect } from "@/components/panel/EasingSelect";
import { FullWindowDrawing } from "@/components/panel/FullWindowDrawing";
import { Panel } from "@/components/panel/Panel";
import panelStyles from "@/components/panel/panel.module.scss";
import { PointsOverlay } from "@/components/panel/PointsOverlay";
import { Range } from "@/components/panel/Range";

import styles from "./stretch.module.scss";

// Capital height of both words in viewBox units (the old hand-made L was
// 200 tall).
const CAP_HEIGHT = 200;
// Space between "Soul" and "Fresh", as a fraction of the capital height.
const WORD_GAP = 0.35;

/** Lay out `text` with its capitals CAP_HEIGHT tall. */
function word(font: FontData, text: string) {
  return layoutText(font, text, {
    size: (CAP_HEIGHT * font.unitsPerEm) / font.capHeight,
  });
}

// Every letter in one shape so the sweep runs across both words. Centered
// on the origin: horizontally by width, vertically by capital height.
const LETTERS: Shape = (() => {
  const soul = word(archivoBlack400, "Soul");
  const fresh = word(playfairDisplay700Italic, "Fresh");
  const gap = CAP_HEIGHT * WORD_GAP;
  const left = -(soul.width + gap + fresh.width) / 2;
  const top = CAP_HEIGHT / 2;
  return [
    ...soul.glyphs.flatMap((glyph) => translate(glyph.shape, left, top)),
    ...fresh.glyphs.flatMap((glyph) =>
      translate(glyph.shape, left + soul.width + gap, top),
    ),
  ];
})();

// How the letters blend with the background behind them. "normal" draws
// them dark; the others draw them white so they invert what's behind.
const BLEND_MODES = ["normal", "difference", "exclusion"] as const;
type BlendMode = (typeof BLEND_MODES)[number];

const MAX_DISTANCE = 800;
const MAX_SCALE = 2;
// Room for the letters at their largest plus their furthest destination in
// any direction. The letters are centered on the origin, so scaling their
// points scales their bounds.
const VIEW_BOX = (() => {
  const points = shapePoints(LETTERS);
  const xs = points.map(([x]) => x * MAX_SCALE);
  const ys = points.map(([, y]) => y * MAX_SCALE);
  const x = Math.min(...xs) - MAX_DISTANCE;
  const y = Math.min(...ys) - MAX_DISTANCE;
  const width = Math.max(...xs) + MAX_DISTANCE - x;
  const height = Math.max(...ys) + MAX_DISTANCE - y;
  return `${x} ${y} ${width} ${height}`;
})();

/** Prototype of the stretch animation with controls for each setting. */
export function StretchPrototype() {
  const [progress, setProgress] = React.useState(0);
  const [angle, setAngle] = React.useState(180);
  const [distance, setDistance] = React.useState(MAX_DISTANCE);
  const [scale, setScale] = React.useState(1);
  const [pointDuration, setPointDuration] = React.useState(0.3);
  const [easing, setEasing] = React.useState<EasingName>("easeInOutCubic");
  const [progressEasing, setProgressEasing] =
    React.useState<EasingName>("linear");
  const [seconds, setSeconds] = React.useState(1);
  // The run in progress, if any. A new object on every click, so a click
  // mid-play restarts the animation from wherever it is.
  const [run, setRun] = React.useState<{ from: number; to: number } | null>(
    null,
  );
  // Whether the next click runs toward 1. Flips on every click, so every
  // other click animates back to the beginning.
  const [forward, setForward] = React.useState(true);
  const [showPoints, setShowPoints] = React.useState(false);
  const [controlsFollowAnchors, setControlsFollowAnchors] =
    React.useState(false);
  const [blendMode, setBlendMode] = React.useState<BlendMode>("normal");
  // How many times the background has been switched. The drawing shuffles
  // its own order, so this counts through that.
  const [drawing, setDrawing] = React.useState(0);

  // Animate progress from `run.from` to `run.to`. `seconds` is the length of a
  // full 0–1 run, so a partial run takes proportionally less.
  React.useEffect(() => {
    if (!run) return;
    const { from, to } = run;
    const duration = Math.abs(to - from) * seconds * 1000;
    let frame = 0;
    const startTime = performance.now();
    const tick = (now: number) => {
      const t = duration > 0 ? Math.min(1, (now - startTime) / duration) : 1;
      setProgress(from + (to - from) * t);
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setRun(null);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, seconds]);

  // Run toward the end, or back to the beginning on every other click.
  const play = () => {
    setRun({ from: progress, to: forward ? 1 : 0 });
    setForward(!forward);
  };

  const shape = stretchShape(LETTERS, progress, {
    angle,
    distance,
    scale,
    pointDuration,
    easing: easings[easing],
    progressEasing: easings[progressEasing],
    controlsFollowAnchors,
  });

  return (
    <>
      <FullWindowDrawing index={drawing} />

      {/* The stage is fixed, which makes it a stacking context, so the blend
          mode goes on it rather than the SVG or it would only blend with the
          stage's own transparent backdrop. It fills the window, so a click
          anywhere plays the animation. */}
      <div
        className={styles.stage}
        style={{ mixBlendMode: blendMode }}
        onClick={play}
      >
        <svg
          className={styles.stretchSvg}
          viewBox={VIEW_BOX}
          data-inverted={blendMode !== "normal" || undefined}
        >
          <path d={toPathData(shape)} />
          {showPoints && <PointsOverlay shape={shape} />}
        </svg>
      </div>

      <Panel>
        <Range
          label="Progress"
          unit="fraction"
          value={progress}
          min={0}
          max={1}
          step={0.001}
          onChange={(v) => {
            setRun(null);
            setProgress(v);
          }}
        />
        <EasingSelect
          label="Progress easing"
          value={progressEasing}
          onChange={setProgressEasing}
        />
        <Range
          label="Direction"
          unit="degrees"
          value={angle}
          min={0}
          max={359}
          step={1}
          onChange={setAngle}
        />
        <Range
          label="Distance"
          unit="units"
          value={distance}
          min={0}
          max={MAX_DISTANCE}
          step={1}
          onChange={setDistance}
        />
        <Range
          label="Scale"
          unit="times"
          value={scale}
          min={0.1}
          max={MAX_SCALE}
          step={0.01}
          onChange={setScale}
        />
        <Range
          label="Point duration"
          unit="fraction"
          value={pointDuration}
          min={0.05}
          max={1}
          step={0.01}
          onChange={setPointDuration}
        />
        <Range
          label="Play length"
          unit="seconds"
          value={seconds}
          min={0.25}
          max={10}
          step={0.25}
          onChange={setSeconds}
        />
        <EasingSelect
          label="Point easing"
          value={easing}
          onChange={setEasing}
        />
        <label className={panelStyles.field}>
          Blend mode
          <select
            value={blendMode}
            onChange={(e) => setBlendMode(e.target.value as BlendMode)}
          >
            {BLEND_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {mode}
              </option>
            ))}
          </select>
        </label>
        <label className={panelStyles.checkbox}>
          <input
            type="checkbox"
            checked={controlsFollowAnchors}
            onChange={(e) => setControlsFollowAnchors(e.target.checked)}
          />
          Control points follow anchors
        </label>
        <label className={panelStyles.checkbox}>
          <input
            type="checkbox"
            checked={showPoints}
            onChange={(e) => setShowPoints(e.target.checked)}
          />
          Show points
        </label>
        <button type="button" onClick={() => setDrawing((d) => d + 1)}>
          Switch background
        </button>
      </Panel>
    </>
  );
}
