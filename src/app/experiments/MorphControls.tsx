"use client";

import { EasingSelect } from "./EasingSelect";
import type { EasingName } from "./(prototypes)/morph/morph";
import { Range } from "./Range";
import styles from "./morph-controls.module.scss";

/** A rectangle's corners; the points slider adds anchors beyond these. */
export const MIN_POINTS = 4;
export const MAX_POINTS = 20;

/** Everything the settings panel controls about a morphing rectangle. */
export interface MorphSettings {
  /** Anchors in the outline, corners included. */
  pointCount: number;
  /** Smallest gap between any two points, as a percentage of the perimeter. */
  spacing: number;
  /** Direction of the sweep in degrees. 0 is right, 90 is down. */
  angle: number;
  /** How much of the timeline (0–1] each point spends moving. */
  pointDuration: number;
  /** How each point eases through its own move. */
  easing: EasingName;
  /** Eases the whole timeline, spreading the points' moves out over it. */
  progressEasing: EasingName;
  showPoints: boolean;
  /** Seeds the random placement of the extra points. */
  seed: number;
}

export const defaultMorphSettings: MorphSettings = {
  pointCount: MIN_POINTS,
  spacing: 8,
  angle: 180,
  pointDuration: 0.3,
  easing: "easeInOutCubic",
  progressEasing: "linear",
  showPoints: false,
  seed: 1,
};

/** The settings that decide how many points there are and where. */
export type PointLayout = Pick<MorphSettings, "pointCount" | "seed">;

/** A random point count and a fresh seed for placing the points. */
export function randomPointLayout(): PointLayout {
  const span = MAX_POINTS - MIN_POINTS + 1;
  return {
    pointCount: MIN_POINTS + Math.floor(Math.random() * span),
    seed: Math.floor(Math.random() * 2 ** 32),
  };
}

/** A random whole-degree sweep direction. */
export function randomAngle(): number {
  return Math.floor(Math.random() * 360);
}

/** `settings` with a new point count, point positions and direction. */
export function randomizeSettings(settings: MorphSettings): MorphSettings {
  return { ...settings, ...randomPointLayout(), angle: randomAngle() };
}

interface Props {
  settings: MorphSettings;
  onChange: (settings: MorphSettings) => void;
  /** 0 is full size, 1 is shrunk. The slider shows only with both. */
  progress?: number;
  onProgressChange?: (progress: number) => void;
  /** Length of a timed run. The slider shows only with both. */
  seconds?: number;
  onSecondsChange?: (seconds: number) => void;
  /** Hides the points and direction sliders. */
  hidePoints?: boolean;
  hideDirection?: boolean;
  /** The Randomize button shows only with this. */
  onRandomize?: () => void;
  /** Extra controls an experiment adds, after the shared ones. */
  children?: React.ReactNode;
  /** Added to the panel's own class, e.g. to hide it on small screens. */
  className?: string;
}

/** Settings panel for a morphing rectangle, pinned to the top right. */
export function MorphControls({
  settings,
  onChange,
  progress,
  onProgressChange,
  seconds,
  onSecondsChange,
  hidePoints,
  hideDirection,
  onRandomize,
  children,
  className,
}: Props) {
  const set = <K extends keyof MorphSettings>(
    key: K,
    value: MorphSettings[K],
  ) => onChange({ ...settings, [key]: value });

  return (
    <form
      className={
        className ? `${styles.controls} ${className}` : styles.controls
      }
      onSubmit={(e) => e.preventDefault()}
    >
      {progress !== undefined && onProgressChange && (
        <Range
          label="Progress"
          unit="fraction"
          value={progress}
          min={0}
          max={1}
          step={0.001}
          onChange={onProgressChange}
        />
      )}
      <EasingSelect
        label="Progress easing"
        value={settings.progressEasing}
        onChange={(v) => set("progressEasing", v)}
      />
      {!hidePoints && (
        <Range
          label="Points"
          unit="count"
          value={settings.pointCount}
          min={MIN_POINTS}
          max={MAX_POINTS}
          step={1}
          onChange={(v) => set("pointCount", v)}
        />
      )}
      <Range
        label="Min spacing (of perimeter)"
        unit="percent"
        value={settings.spacing}
        min={0}
        max={15}
        step={0.5}
        onChange={(v) => set("spacing", v)}
      />
      {!hideDirection && (
        <Range
          label="Direction"
          unit="degrees"
          value={settings.angle}
          min={0}
          max={359}
          step={1}
          onChange={(v) => set("angle", v)}
        />
      )}
      <Range
        label="Point duration"
        unit="fraction"
        value={settings.pointDuration}
        min={0.05}
        max={1}
        step={0.01}
        onChange={(v) => set("pointDuration", v)}
      />
      {seconds !== undefined && onSecondsChange && (
        <Range
          label="Play length"
          unit="seconds"
          value={seconds}
          min={0.25}
          max={10}
          step={0.25}
          onChange={onSecondsChange}
        />
      )}
      <EasingSelect
        label="Point easing"
        value={settings.easing}
        onChange={(v) => set("easing", v)}
      />
      <label className={styles.checkbox}>
        <input
          type="checkbox"
          checked={settings.showPoints}
          onChange={(e) => set("showPoints", e.target.checked)}
        />
        Show points
      </label>
      {children}
      {onRandomize && (
        <button type="button" onClick={onRandomize}>
          Randomize
        </button>
      )}
    </form>
  );
}
