import { easingNames, type EasingName } from "./easings";

interface Props {
  label: string;
  value: EasingName;
  onChange: (value: EasingName) => void;
}

/** A labelled picker for the shared easings, for settings panels. */
export function EasingSelect({ label, value, onChange }: Props) {
  return (
    <label>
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
