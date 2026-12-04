import { PageBackground, rainbowGradient } from "@/components/background-gradient";

import { DEFAULT_START_HUE } from "../(prototypes)/header/headerLayout";

import { HUE_ATTRIBUTE, HUE_OFFSETS } from "./choices";

/**
 * The page's colors for each saved hue, picked by the page's chosen hue
 * offset (`HUE_ATTRIBUTE`, see `RandomChoiceScript`), so the first paint
 * has them: the window's background (`PageBackground`), and the custom
 * properties `--page-gradient`, for the `BackgroundGradient`, and
 * `--page-about-color`, for the about section's title and links.
 */
export function HueStyles({ count }: { count: number }) {
  const rules = HUE_OFFSETS.map((offset) => {
    // The gradient ends on its first hue, so the about section, at the
    // bottom, sits on about that color. Its inverse, 255 minus each
    // channel, is the same saturation and lightness turned 180°: what a
    // white exclusion blend would show there, so the title is drawn in
    // it instead of blending, and the links darken it (see `About`).
    const aboutHue = (((DEFAULT_START_HUE + offset + 180) % 360) + 360) % 360;
    return `[${HUE_ATTRIBUTE}="${offset}"] {
  --page-gradient: ${rainbowGradient(count, offset)};
  --page-about-color: hsl(${aboutHue}deg 50% 50%);
}`;
  });
  return (
    <>
      {HUE_OFFSETS.map((offset) => (
        <PageBackground
          key={offset}
          count={count}
          hueOffset={offset}
          when={`[${HUE_ATTRIBUTE}="${offset}"]`}
        />
      ))}
      <style>{rules.join("\n")}</style>
    </>
  );
}
