import {
  drawingNames,
  drawingOpacityProperty,
  drawings,
} from "@/components/background-drawing/drawings";
import {
  BRIGHTNESS_PROPERTY,
  GRADIENT_BRIGHTNESS,
  GRADIENT_SATURATION,
  SATURATION_PROPERTY,
} from "@/components/background-gradient";
import { BRIGHTNESS_PRESETS, brightnessVars } from "@/components/header/brightness";
import { DEFAULT_YEARS_OPACITY } from "@/components/header/settings";

import { BRIGHTNESS_ATTRIBUTE, DEFAULT_THEME, SYSTEM_THEME, THEMES } from "./choices";

/** How long a change of theme takes. */
const TRANSITION = "0.6s";

/**
 * The properties of `brightnessVars` that can change smoothly, registered
 * with their types so the root can transition them, with the values they
 * have without a theme. The blends switch at once.
 */
const TRANSITIONED = [
  { property: SATURATION_PROPERTY, syntax: "<percentage>", initial: `${GRADIENT_SATURATION}%` },
  { property: BRIGHTNESS_PROPERTY, syntax: "<percentage>", initial: `${GRADIENT_BRIGHTNESS}%` },
  { property: "--tagline-fill", syntax: "<color>", initial: "#111" },
  { property: "--years-color", syntax: "<color>", initial: "black" },
  { property: "--years-opacity", syntax: "<number>", initial: String(DEFAULT_YEARS_OPACITY) },
  { property: "--ui-color", syntax: "<color>", initial: "#111" },
  ...drawingNames.map((name) => ({
    property: drawingOpacityProperty(name),
    syntax: "<number>",
    initial: String(drawings[name].opacity),
  })),
];

/**
 * The page's colouring for each theme's brightness preset, picked by the
 * page's `BRIGHTNESS_ATTRIBUTE` (see `ThemeSwitch`), on the document's root
 * so the window's background follows too, and in the first paint. A theme
 * without a saved preset of its name has no rule, so leaves the gradient's
 * defaults. Without JavaScript the attribute stays `SYSTEM_THEME` (see
 * `choices.ts`), which gets the default theme's preset, or the Dark one
 * when the system prefers dark; with JavaScript the switch alone decides.
 * A change of theme fades: the properties are registered, so the root
 * transitions them, and everything drawn from them follows, unless motion
 * is reduced.
 */
export function BrightnessStyles() {
  const registrations = TRANSITIONED.map(
    ({ property, syntax, initial }) =>
      `@property ${property} { syntax: "${syntax}"; inherits: true; initial-value: ${initial}; }`,
  );
  const transition = `html {
  transition: ${TRANSITIONED.map(({ property }) => `${property} ${TRANSITION}`).join(", ")};
}
@media (prefers-reduced-motion: reduce) {
  html { transition: none; }
}`;
  const vars = (name: string) => {
    const preset = BRIGHTNESS_PRESETS.find((p) => p.name === name);
    if (!preset) return undefined;
    return Object.entries(brightnessVars(preset))
      .map(([property, value]) => `  ${property}: ${value};`)
      .join("\n");
  };
  const page = (name: string) => `html:has([${BRIGHTNESS_ATTRIBUTE}="${name}"])`;
  const rules = THEMES.flatMap((name) => {
    const body = vars(name);
    if (body === undefined) return [];
    const selectors =
      name === DEFAULT_THEME ? [page(name), page(SYSTEM_THEME)] : [page(name)];
    return [`${selectors.join(",\n")} {\n${body}\n}`];
  });
  const dark = vars("Dark");
  const system =
    dark === undefined
      ? []
      : [
          `@media (prefers-color-scheme: dark) {\n${page(SYSTEM_THEME)} {\n${dark}\n}\n}`,
        ];
  return (
    <style>
      {[...registrations, transition, ...rules, ...system].join("\n")}
    </style>
  );
}
