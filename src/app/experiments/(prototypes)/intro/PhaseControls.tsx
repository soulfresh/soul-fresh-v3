import React from "react";

import { EasingSelect } from "../../EasingSelect";
import { easings, type EasingName } from "../../easings";
import { Range } from "../../Range";
import type { StaggerOptions } from "../../stagger";

import { staggerSpan, WordMotionControls, type WordMotion } from "./WordMotion";

import styles from "./intro.module.scss";

/** How one phase of the intro moves the logo. */
export interface PhaseSettings {
  /** How long each word, or each letter of a split word, takes. */
  seconds: number;
  pointDuration: number;
  easing: EasingName;
  progressEasing: EasingName;
  soul: WordMotion;
  fresh: WordMotion;
  /** How long after "Soul" starts "Fresh" starts, in seconds. */
  freshDelay: number;
}

/** The phase's length: until the last piece of either word arrives. */
export function phaseSeconds(settings: PhaseSettings): number {
  return (
    Math.max(
      staggerSpan(settings.soul),
      settings.freshDelay + staggerSpan(settings.fresh),
    ) + settings.seconds
  );
}

/** The phase's stretch timing, without a direction or distance. */
export function phaseStagger(
  settings: PhaseSettings,
): Omit<StaggerOptions, "angle"> {
  return {
    pointDuration: settings.pointDuration,
    easing: easings[settings.easing],
    progressEasing: easings[settings.progressEasing],
  };
}

interface Props {
  title: string;
  /** Whether the group starts expanded. */
  defaultOpen?: boolean;
  settings: PhaseSettings;
  onChange: (settings: PhaseSettings) => void;
  progress: number;
  /** Called when the Progress slider is dragged. */
  onScrub: (progress: number) => void;
  /** Settings particular to the phase, shown first. */
  children?: React.ReactNode;
}

/** A collapsible group of one phase's settings, for the settings panel. */
export function PhaseControls({
  title,
  defaultOpen,
  settings,
  onChange,
  progress,
  onScrub,
  children,
}: Props) {
  const set = <K extends keyof PhaseSettings>(key: K, v: PhaseSettings[K]) =>
    onChange({ ...settings, [key]: v });

  return (
    <details className={styles.phase} open={defaultOpen}>
      <summary>{title}</summary>
      <div className={styles.phaseBody}>
        {children}
        <Range
          label="Progress"
          unit="fraction"
          value={progress}
          min={0}
          max={1}
          step={0.001}
          onChange={onScrub}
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
          legend="Soul"
          value={settings.soul}
          onChange={(v) => set("soul", v)}
        />
        <WordMotionControls
          legend="Fresh"
          value={settings.fresh}
          onChange={(v) => set("fresh", v)}
        >
          <Range
            label="Delay"
            unit="seconds"
            value={settings.freshDelay}
            min={0}
            max={5}
            step={0.05}
            onChange={(v) => set("freshDelay", v)}
          />
        </WordMotionControls>
      </div>
    </details>
  );
}
