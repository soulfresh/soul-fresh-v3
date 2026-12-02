"use client";

import React from "react";

import {
  MorphControls,
  randomAngle,
  randomPointLayout,
  type MorphSettings,
  type PointLayout,
} from "../../MorphControls";
import { EasingSelect } from "../../EasingSelect";
import { Panel } from "../../Panel";
import panelStyles from "../../panel.module.scss";
import { PresetControls } from "../../PresetControls";
import { Range } from "../../Range";
import type { Point } from "../morph/morph";
import { RevealVideo } from "./RevealVideo";
import type { VideoSource } from "./videoSources";
import type { Size } from "./videoSize";
import { DEFAULT_SETTINGS, type RevealSettings } from "./settings";
import styles from "./reveal.module.scss";

/** What a placeholder picks for itself each time it is fully visible. */
type Variant = PointLayout & Pick<MorphSettings, "angle">;

export interface RevealItem extends Size {
  id: string;
  name: string;
  sources: VideoSource[];
  poster?: string;
}

/**
 * How much of the element is inside the viewport, 0..1, as a fraction of
 * the most of it that can fit. An element taller than the viewport counts
 * as fully visible once it fills the viewport, so it can still reach 1.
 */
function visibleFraction(el: Element): number {
  const { top, bottom, height } = el.getBoundingClientRect();
  const fits = Math.min(height, window.innerHeight);
  if (fits <= 0) return 0;
  const visible = Math.min(bottom, window.innerHeight) - Math.max(top, 0);
  return Math.min(1, Math.max(0, visible / fits));
}

/**
 * Where the light that casts the placeholders' shadows sits, as fractions
 * of the viewport: at its left edge, halfway down.
 */
const LIGHT: Point = [0, 0.5];

/** Where a placeholder sits relative to the light before it is measured. */
const UNMEASURED: Point = [1, 0];

/** The element's centre relative to the light, in px. */
function fromLight(el: Element): Point {
  const { left, top, width, height } = el.getBoundingClientRect();
  return [
    left + width / 2 - LIGHT[0] * window.innerWidth,
    top + height / 2 - LIGHT[1] * window.innerHeight,
  ];
}

/**
 * The direction a shadow falls in, as a unit vector: away from the light,
 * so placeholders above it cast their shadows upwards and those below it
 * downwards. `tilt` scales the vertical part first, so 0 always points
 * straight across and higher values turn further up or down.
 */
function shadowDirection([dx, dy]: Point, tilt: number): Point {
  const tilted = dy * tilt;
  const length = Math.hypot(dx, tilted);
  return length > 0 ? [dx / length, tilted / length] : [1, 0];
}

/**
 * Maps visibility to morph progress: shrunk (1) while at most half is on
 * screen, full size (0) once all of it is, or once it fills the viewport.
 */
function morphProgress(visible: number): number {
  return 1 - Math.min(1, Math.max(0, (visible - 0.5) / 0.5));
}

/**
 * The project videos at their natural sizes, each clipped to a rectangle
 * that morphs from half size to the full video as it scrolls fully into
 * view, with the morph experiment's settings panel.
 *
 * Each time a placeholder becomes fully visible it picks its own random
 * point count, layout and direction, so its next transition moves
 * differently. At full size every point sits on the rectangle's edges, so
 * the swap is invisible.
 *
 * Shadows fall away from a light at the left of the viewport, so each one
 * turns up or down as its placeholder scrolls past.
 *
 * The panel holds the settings every placeholder shares, which can be
 * saved as presets. Progress follows scrolling and the rest are picked per
 * placeholder, so it leaves out the progress, points and direction sliders
 * and the Randomize button, and adds the easing for each placeholder's
 * scroll scale, the gap between placeholders and their shadow's opacity,
 * distances, tilt and stretch.
 */
export function RevealPrototype({ items }: { items: RevealItem[] }) {
  const [settings, setSettings] = React.useState(DEFAULT_SETTINGS);
  const {
    morph,
    scaleEasing,
    gap,
    shadowOpacity,
    shadowDistance,
    outShadowDistance,
    shadowTilt,
    stretchShadow,
    outShadowStretch,
  } = settings;
  const update = (changes: Partial<RevealSettings>) =>
    setSettings((prev) => ({ ...prev, ...changes }));
  // Presets saved before a setting existed lack it, so fall back to the
  // defaults.
  const loadPreset = (preset: RevealSettings) =>
    setSettings({
      ...DEFAULT_SETTINGS,
      ...preset,
      morph: { ...DEFAULT_SETTINGS.morph, ...preset.morph },
    });
  // Each placeholder's progress; shrunk until measured after mounting.
  const [progress, setProgress] = React.useState(() => items.map(() => 1));
  // Each placeholder's own points and direction, once it has picked them.
  const [variants, setVariants] = React.useState<(Variant | undefined)[]>([]);
  // Each placeholder's centre relative to the light, for its shadow.
  const [offsets, setOffsets] = React.useState<Point[]>(() =>
    items.map(() => UNMEASURED),
  );
  const refs = React.useRef<(HTMLDivElement | null)[]>([]);
  // Progress as of the last measurement, to spot arrivals at full size.
  const lastProgress = React.useRef(progress);

  React.useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const els = refs.current.slice(0, items.length);
      const next = els.map((el) =>
        el ? morphProgress(visibleFraction(el)) : 1,
      );
      // Keep the old array when nothing moved, so React can skip the render.
      setProgress((prev) =>
        next.every((p, i) => p === prev[i]) ? prev : next,
      );
      const nextOffsets = els.map((el) => (el ? fromLight(el) : UNMEASURED));
      setOffsets((prev) =>
        nextOffsets.every(
          ([x, y], i) => x === prev[i]?.[0] && y === prev[i]?.[1],
        )
          ? prev
          : nextOffsets,
      );

      // Placeholders that have just become fully visible pick new points and
      // a new direction.
      const before = lastProgress.current;
      lastProgress.current = next;
      const arrived = next.flatMap((p, i) =>
        p === 0 && before[i] !== 0 ? [i] : [],
      );
      if (arrived.length > 0) {
        const fresh = arrived.map((): Variant => ({
          ...randomPointLayout(),
          angle: randomAngle(),
        }));
        setVariants((prev) => {
          const updated = [...prev];
          arrived.forEach((i, j) => (updated[i] = fresh[j]));
          return updated;
        });
      }
    };
    // Coalesce scroll and resize events into one measurement per frame.
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
    // Measure again when the gap changes, since it moves the placeholders
    // without a scroll.
  }, [items.length, gap]);

  // A placeholder's settings, with its own picks once it has them. Until
  // then, the seed is offset per placeholder so each gets its own points.
  const settingsFor = (i: number): [MorphSettings, number] => {
    const variant = variants[i];
    return variant ? [{ ...morph, ...variant }, 0] : [morph, i];
  };

  return (
    <>
      <section className={styles.projects} style={{ gap: `${gap}vh` }}>
        {items.map((item, i) => {
          const [itemSettings, seedOffset] = settingsFor(i);
          return (
            <RevealVideo
              key={item.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              width={item.width}
              height={item.height}
              sources={item.sources}
              poster={item.poster}
              title={item.name}
              progress={progress[i] ?? 1}
              settings={itemSettings}
              seedOffset={seedOffset}
              scaleEasing={scaleEasing}
              shadowOpacity={shadowOpacity}
              shadowDistance={shadowDistance}
              outShadowDistance={outShadowDistance}
              outShadowStretch={stretchShadow ? outShadowStretch : 1}
              shadowDirection={shadowDirection(
                offsets[i] ?? UNMEASURED,
                shadowTilt,
              )}
            />
          );
        })}
      </section>
      <Panel>
        <PresetControls
          endpoint="/experiments/reveal/presets"
          settings={settings}
          onLoad={loadPreset}
        />
        <MorphControls
          settings={morph}
          onChange={(next) => update({ morph: next })}
          hidePoints
          hideDirection
        >
          <EasingSelect
            label="Scale easing"
            value={scaleEasing}
            onChange={(v) => update({ scaleEasing: v })}
          />
          <Range
            label="Gap"
            unit="vh"
            value={gap}
            min={0}
            max={100}
            step={1}
            onChange={(v) => update({ gap: v })}
          />
          <Range
            label="Shadow opacity"
            unit="fraction"
            value={shadowOpacity}
            min={0}
            max={1}
            step={0.01}
            onChange={(v) => update({ shadowOpacity: v })}
          />
          <Range
            label="Shadow distance"
            unit="px"
            value={shadowDistance}
            min={0}
            max={80}
            step={1}
            onChange={(v) => update({ shadowDistance: v })}
          />
          <Range
            label="Shadow distance (out)"
            unit="px"
            value={outShadowDistance}
            min={0}
            max={80}
            step={1}
            onChange={(v) => update({ outShadowDistance: v })}
          />
          <Range
            label="Shadow tilt"
            unit="times"
            value={shadowTilt}
            min={0}
            max={4}
            step={0.05}
            onChange={(v) => update({ shadowTilt: v })}
          />
          <label className={panelStyles.checkbox}>
            <input
              type="checkbox"
              checked={stretchShadow}
              onChange={(e) => update({ stretchShadow: e.target.checked })}
            />
            Stretch shadow
          </label>
          {stretchShadow && (
            <Range
              label="Shadow stretch (out)"
              unit="times"
              value={outShadowStretch}
              min={1}
              max={3}
              step={0.05}
              onChange={(v) => update({ outShadowStretch: v })}
            />
          )}
        </MorphControls>
      </Panel>
    </>
  );
}
