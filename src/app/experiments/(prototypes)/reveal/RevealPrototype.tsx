"use client";

import React from "react";

import {
  MorphControls,
  randomAngle,
  randomPointLayout,
  type MorphSettings,
  type PointLayout,
} from "@/components/panel/MorphControls";
import { EasingSelect } from "@/components/panel/EasingSelect";
import { Panel } from "@/components/panel/Panel";
import { PresetControls } from "../../PresetControls";
import { Range } from "@/components/panel/Range";
import type { Point } from "@/components/motion/morph";
import {
  easeProgress,
  fromLight,
  morphProgress,
  UNMEASURED,
  visibleFraction,
} from "@/components/reveal/revealMotion";
import { RevealVideo } from "@/components/reveal/RevealVideo";
import type { VideoSource } from "@/components/reveal/videoSources";
import type { Size } from "@/components/reveal/videoSize";
import { DEFAULT_SETTINGS, type RevealSettings } from "@/components/reveal/settings";
import styles from "@/components/reveal/reveal.module.scss";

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
 * A point light above the page casts the shadows, so each one falls away
 * from it and passes smoothly under its placeholder as it passes the
 * light (see `revealLook`).
 *
 * Each placeholder's progress eases after the scroll's (see
 * `easeProgress`), so a quick scroll plays the morph out smoothly.
 *
 * The panel holds the settings every placeholder shares, which can be
 * saved as presets. Progress follows scrolling and the rest are picked per
 * placeholder, so it leaves out the progress, points and direction sliders
 * and the Randomize button, and adds the easing for each placeholder's
 * scroll scale, the gap between placeholders, their shadow's opacity, the
 * light's position and height, and how high the placeholders float.
 */
export function RevealPrototype({ items }: { items: RevealItem[] }) {
  const [settings, setSettings] = React.useState(DEFAULT_SETTINGS);
  const {
    morph,
    scaleEasing,
    gap,
    shadowOpacity,
    outShadowOpacity,
    lightX,
    lightY,
    lightHeight,
    elevation,
    outElevation,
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
      const nextOffsets = els.map((el) =>
        el ? fromLight(el, [lightX, lightY]) : UNMEASURED,
      );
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
    // Measure again when the gap or the light moves, since either moves the
    // placeholders relative to the light without a scroll.
  }, [items.length, gap, lightX, lightY]);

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
              lightOffset={offsets[i] ?? UNMEASURED}
              lightHeight={lightHeight}
              elevation={elevation}
              outElevation={outElevation}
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
            label="Light x"
            unit="fraction"
            value={lightX}
            min={-1}
            max={2}
            step={0.01}
            onChange={(v) => update({ lightX: v })}
          />
          <Range
            label="Light y"
            unit="fraction"
            value={lightY}
            min={-1}
            max={2}
            step={0.01}
            onChange={(v) => update({ lightY: v })}
          />
          <Range
            label="Light height"
            unit="px"
            value={lightHeight}
            min={100}
            max={5000}
            step={10}
            onChange={(v) => update({ lightHeight: v })}
          />
          <Range
            label="Elevation"
            unit="px"
            value={elevation}
            min={0}
            max={1000}
            step={1}
            onChange={(v) => update({ elevation: v })}
          />
          <Range
            label="Elevation (out)"
            unit="px"
            value={outElevation}
            min={0}
            max={1000}
            step={1}
            onChange={(v) => update({ outElevation: v })}
          />
        </MorphControls>
      </Panel>
    </>
  );
}
