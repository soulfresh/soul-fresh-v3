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
import {
  easeProgress,
  fromLight,
  morphProgress,
  shadowDirection,
  UNMEASURED,
  visibleFraction,
} from "./revealMotion";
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
 * Each placeholder's progress eases after the scroll's (see
 * `easeProgress`), so a quick scroll plays the morph out smoothly.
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
    outShadowOpacity,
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
    // The progress shown, easing after the scroll's; set by the first
    // measurement, so nothing animates on load.
    let shown: number[] | undefined;
    let lastTime = 0;
    let frame = 0;
    const update = (time?: number) => {
      frame = 0;
      const els = refs.current.slice(0, items.length);
      const targets = els.map((el) =>
        el ? morphProgress(visibleFraction(el)) : 1,
      );
      const dt = time && lastTime ? (time - lastTime) / 1000 : 0;
      lastTime = time ?? 0;
      const last = shown;
      const next =
        last?.length === targets.length
          ? targets.map((target, i) => easeProgress(last[i], target, dt))
          : targets;
      shown = next;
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

      // Keep easing until every placeholder has caught up; the next scroll
      // starts it again.
      if (next.some((p, i) => p !== targets[i])) {
        frame = requestAnimationFrame(update);
      } else {
        lastTime = 0;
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
              outShadowOpacity={outShadowOpacity}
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
            label="Shadow opacity (out)"
            unit="fraction"
            value={outShadowOpacity}
            min={0}
            max={1}
            step={0.01}
            onChange={(v) => update({ outShadowOpacity: v })}
          />
          <Range
            label="Shadow distance"
            unit="px"
            value={shadowDistance}
            min={0}
            max={400}
            step={1}
            onChange={(v) => update({ shadowDistance: v })}
          />
          <Range
            label="Shadow distance (out)"
            unit="px"
            value={outShadowDistance}
            min={0}
            max={400}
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
