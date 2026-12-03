import styles from "./panel.module.scss";

/** How a range's value reads, by its unit. */
const UNITS = {
  /** A 0–1 fraction, shown as a percentage. */
  fraction: (v: number) => `${round(v * 100, 1)}%`,
  /** Already a percentage. */
  percent: (v: number) => `${round(v)}%`,
  seconds: (v: number) => `${round(v)}s`,
  degrees: (v: number) => `${round(v)}°`,
  /** A multiplier. */
  times: (v: number) => `${round(v)}×`,
  /** CSS rem, to a sixteenth (a pixel at the default font size). */
  rem: (v: number) => `${round(v, 4)}rem`,
  /** CSS pixels. */
  px: (v: number) => `${round(v)}px`,
  /** Multiples of the font size. */
  em: (v: number) => `${round(v)}em`,
  /** Percent of the window's height. */
  vh: (v: number) => `${round(v)}vh`,
  /** SVG viewBox units. */
  units: (v: number) => `${round(v)} units`,
  /** A plain count. */
  count: (v: number) => `${round(v)}`,
} satisfies Record<string, (value: number) => string>;

export type RangeUnit = keyof typeof UNITS;

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: RangeUnit;
  onChange: (value: number) => void;
}

/**
 * A labelled range input showing its current value with its unit, for
 * settings panels.
 */
export function Range({ label, value, min, max, step, unit, onChange }: Props) {
  return (
    <label className={styles.field}>
      <span>
        {label} <output>{UNITS[unit](value)}</output>
      </span>
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

function round(n: number, digits = 3) {
  return Number(n.toFixed(digits));
}
