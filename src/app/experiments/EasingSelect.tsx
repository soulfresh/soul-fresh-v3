import { easingNames, type EasingName } from "./easings";

interface Props {
  value: EasingName;
  onChange: (value: EasingName) => void;
}

/** A labelled picker for the shared easings, for settings panels. */
export function EasingSelect({ value, onChange }: Props) {
  return (
    <label>
      Easing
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
