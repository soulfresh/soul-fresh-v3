import { easingNames, type EasingName } from "@/components/motion/easings";
import styles from "./panel.module.scss";

interface Props {
  label: string;
  value: EasingName;
  onChange: (value: EasingName) => void;
}

/** A labelled picker for the shared easings, for settings panels. */
export function EasingSelect({ label, value, onChange }: Props) {
  return (
    <label className={styles.field}>
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as EasingName)}
      >
        {easingNames.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
