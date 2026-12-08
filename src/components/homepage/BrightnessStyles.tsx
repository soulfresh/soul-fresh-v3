import { BRIGHTNESS_PRESETS, brightnessVars } from "@/components/header/brightness";

import { BRIGHTNESS_ATTRIBUTE, THEMES } from "./choices";

/**
 * The page's colouring for each theme's brightness preset, picked by the
 * page's `BRIGHTNESS_ATTRIBUTE` (see `ThemeSwitch`), on the document's root
 * so the window's background follows too, and in the first paint. A theme
 * without a saved preset of its name has no rule, so leaves the gradient's
 * defaults.
 */
export function BrightnessStyles() {
  const rules = THEMES.flatMap((name) => {
    const preset = BRIGHTNESS_PRESETS.find((p) => p.name === name);
    if (!preset) return [];
    const vars = Object.entries(brightnessVars(preset))
      .map(([property, value]) => `  ${property}: ${value};`)
      .join("\n");
    return [`html:has([${BRIGHTNESS_ATTRIBUTE}="${name}"]) {\n${vars}\n}`];
  });
  return <style>{rules.join("\n")}</style>;
}
