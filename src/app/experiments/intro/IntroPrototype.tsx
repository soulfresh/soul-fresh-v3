"use client";

import React from "react";

import {
  easings,
  shapePoints,
  stretchShape,
  toPathData,
  translate,
  type EasingName,
  type Shape,
} from "@/app/experiments/stretch/stretch";
import { logos, placeLogo, type PlacedGlyph } from "@/logos";

import { EasingSelect } from "../EasingSelect";
import { Range } from "../Range";

import styles from "./intro.module.scss";

/** Space around the logo in the viewBox, as a fraction of its larger side. */
const PADDING = 0.5;

/**
 * Prototype of the intro: one saved logo drawn from its glyph shapes,
 * filling the window. "Soul" stretches in from off the left of the window
 * and "Fresh" from off the bottom. Click it to cycle through the saved
 * logos, which replays the animation.
 */
export function IntroPrototype() {
  const [index, setIndex] = React.useState(0);
  // Through the whole intro, 0–1: both words, including the delay before
  // "Fresh".
  const [progress, setProgress] = React.useState(0);
  const [pointDuration, setPointDuration] = React.useState(0.3);
  // How long each word takes to arrive.
  const [seconds, setSeconds] = React.useState(2);
  const [easing, setEasing] = React.useState<EasingName>("easeInOutCubic");
  const [progressEasing, setProgressEasing] =
    React.useState<EasingName>("linear");
  // How long after "Soul" starts "Fresh" starts, in seconds.
  const [freshDelay, setFreshDelay] = React.useState(0);
  // The run in progress, if any. A new object on every start, so starting
  // again mid-play restarts the animation.
  const [run, setRun] = React.useState<{ from: number; to: number } | null>(
    () => ({ from: 0, to: 1 }),
  );
  const windowSize = useWindowSize();

  // The whole intro runs until "Fresh" arrives.
  const totalSeconds = seconds + freshDelay;

  // Animate progress from `run.from` to `run.to`. A full 0–1 run takes
  // `totalSeconds`, so a partial run takes proportionally less.
  React.useEffect(() => {
    if (!run) return;
    const { from, to } = run;
    const duration = Math.abs(to - from) * totalSeconds * 1000;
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
  }, [run, totalSeconds]);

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
  // Where the window's edges are depends on its size.
  if (!windowSize) return null;

  const placed = placeLogo(logo);

  const replay = () => {
    setProgress(0);
    setRun({ from: 0, to: 1 });
  };
  const next = () => {
    setIndex((i) => (i + 1) % logos.logos.length);
    replay();
  };

  // The viewBox follows the logo's own bounds, so every logo fills the same
  // stage however large its saved pixel size was.
  const { x1, y1, x2, y2 } = placed.bounds;
  const pad = Math.max(x2 - x1, y2 - y1) * PADDING;
  const box = {
    x: x1 - pad,
    y: y1 - pad,
    width: x2 - x1 + pad * 2,
    height: y2 - y1 + pad * 2,
  };
  const viewBox = [box.x, box.y, box.width, box.height]
    .map((n) => n.toFixed(2))
    .join(" ");

  // The window's edges in viewBox units. With "meet" the viewBox is scaled to
  // fit and centered, so the window shows more of one axis than it covers.
  const fit = Math.min(
    windowSize.width / box.width,
    windowSize.height / box.height,
  );
  const windowLeft = box.x + box.width / 2 - windowSize.width / fit / 2;
  const windowBottom = box.y + box.height / 2 + windowSize.height / fit / 2;

  // Each word starts just past its window edge, then stretches home.
  const soulPoints = placed.soul.flatMap((glyph) => shapePoints(glyph.shape));
  const soulDistance = Math.max(...soulPoints.map(([x]) => x)) - windowLeft;
  const freshPoints = placed.fresh.flatMap((glyph) => shapePoints(glyph.shape));
  const freshDistance =
    windowBottom - Math.min(...freshPoints.map(([, y]) => y));

  const options = {
    pointDuration,
    easing: easings[easing],
    progressEasing: easings[progressEasing],
  };
  // Each word takes `seconds` from its own start, "Fresh" starting
  // `freshDelay` after "Soul".
  const elapsed = progress * totalSeconds;
  const soul = stretchIn(placed.soul, Math.min(1, elapsed / seconds), {
    ...options,
    angle: 0,
    distance: soulDistance,
  });
  const freshProgress = clamp((elapsed - freshDelay) / seconds);
  const fresh = stretchIn(placed.fresh, freshProgress, {
    ...options,
    angle: 270,
    distance: freshDistance,
  });

  return (
    <>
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
        <Word name="soul" glyphs={soul} />
        <Word name="fresh" glyphs={fresh} />
      </svg>

      <form className={styles.controls} onSubmit={(e) => e.preventDefault()}>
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
        <Range
          label="Fresh delay"
          unit="seconds"
          value={freshDelay}
          min={0}
          max={5}
          step={0.05}
          onChange={setFreshDelay}
        />
        <EasingSelect
          label="Point easing"
          value={easing}
          onChange={setEasing}
        />
        <button type="button" onClick={replay}>
          Replay
        </button>
      </form>
    </>
  );
}

/**
 * `glyphs` stretched in from `distance` back along `angle`: at progress 0
 * they sit that far away, and at 1 they are home. The word stretches as one
 * shape, so the sweep runs across its letters.
 */
function stretchIn(
  glyphs: PlacedGlyph[],
  progress: number,
  options: Parameters<typeof stretchShape>[2],
): PlacedGlyph[] {
  const radians = (options.angle * Math.PI) / 180;
  const dx = -Math.cos(radians) * options.distance;
  const dy = -Math.sin(radians) * options.distance;
  const word: Shape = glyphs.flatMap((glyph) => translate(glyph.shape, dx, dy));
  const stretched = stretchShape(word, progress, options);
  // Split the word back into its letters.
  let start = 0;
  return glyphs.map((glyph) => {
    const end = start + glyph.shape.length;
    const shape = stretched.slice(start, end);
    start = end;
    return { ...glyph, shape };
  });
}

function clamp(n: number) {
  return Math.min(1, Math.max(0, n));
}

/** The window's size, or null until mounted. */
function useWindowSize() {
  const [size, setSize] = React.useState<{
    width: number;
    height: number;
  } | null>(null);
  React.useEffect(() => {
    const update = () =>
      setSize({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return size;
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
