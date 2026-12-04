import React from "react";

import { EasingSelect } from "@/components/panel/EasingSelect";
import { easings, type Easing, type EasingName } from "@/components/motion/easings";
import panelStyles from "@/components/panel/panel.module.scss";
import { Range } from "@/components/panel/Range";

import styles from "./header.module.scss";

/** How one word of the logo enters. */
export interface WordMotion {
  /**
   * "word" stretches every letter as one shape; "letters" stretches each
   * letter on its own, starting them at staggered times.
   */
  split: "word" | "letters";
  /** Seconds from the first letter starting to the last. Letters only. */
  stagger: number;
  /**
   * Spreads the letters' starts over `stagger`. An ease-out starts the
   * first letters close together and spaces the last ones out.
   */
  staggerEasing: EasingName;
  /** Start from the last letter instead of the first. */
  reverse: boolean;
}

/** Seconds from the start of the word until its last piece starts. */
export function staggerSpan(motion: WordMotion): number {
  return motion.split === "letters" ? motion.stagger : 0;
}

/**
 * Each piece's start, in seconds from the start of the word, for `count`
 * pieces in reading order.
 *
 * The easing reshapes the stagger's timeline, as the progress easing does
 * for points: piece k of n starts once the eased timeline reaches
 * k / (n - 1).
 */
export function pieceStarts(count: number, motion: WordMotion): number[] {
  const easing = easings[motion.staggerEasing];
  return Array.from({ length: count }, (_, i) => {
    const k = motion.reverse ? count - 1 - i : i;
    const reach = count > 1 ? k / (count - 1) : 0;
    return motion.stagger * inverse(easing, reach);
  });
}

/**
 * The earliest time 0–1 at which `easing` reaches `value`, by bisection.
 * Exact at the ends, so the first piece starts at 0 and the last at the
 * full stagger even for easings that overshoot.
 */
function inverse(easing: Easing, value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (easing(mid) < value) lo = mid;
    else hi = mid;
  }
  return hi;
}

interface Props {
  legend: string;
  value: WordMotion;
  onChange: (value: WordMotion) => void;
  /** Settings shown above the split, such as a delay. */
  children?: React.ReactNode;
}

/** A word's section of the settings panel. */
export function WordMotionControls({
  legend,
  value,
  onChange,
  children,
}: Props) {
  const set = <K extends keyof WordMotion>(key: K, v: WordMotion[K]) =>
    onChange({ ...value, [key]: v });

  return (
    <fieldset className={styles.word}>
      <legend>{legend}</legend>
      {children}
      <label className={panelStyles.field}>
        Split
        <select
          value={value.split}
          onChange={(e) => set("split", e.target.value as WordMotion["split"])}
        >
          <option value="word">Whole word</option>
          <option value="letters">Letters</option>
        </select>
      </label>
      {value.split === "letters" && (
        <>
          <Range
            label="Stagger"
            unit="seconds"
            value={value.stagger}
            min={0}
            max={3}
            step={0.05}
            onChange={(v) => set("stagger", v)}
          />
          <EasingSelect
            label="Stagger easing"
            value={value.staggerEasing}
            onChange={(v) => set("staggerEasing", v)}
          />
          <label className={panelStyles.checkbox}>
            <input
              type="checkbox"
              checked={value.reverse}
              onChange={(e) => set("reverse", e.target.checked)}
            />
            Stagger from last letter
          </label>
        </>
      )}
    </fieldset>
  );
}
