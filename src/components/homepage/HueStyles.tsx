import { BackgroundGradient } from "@/components/background-gradient";

import { DEFAULT_START_HUE } from "@/components/header/headerLayout";

import { HUE_ATTRIBUTE, HUE_OFFSETS } from "./choices";

/**
 * The page's colors for each saved hue, picked by the page's chosen hue
 * offset (`HUE_ATTRIBUTE`, see `RandomChoiceScript`), so the first paint
 * has them: the body's gradient and the window's background behind it
 * (`BackgroundGradient`), and the custom property `--page-about-color`,
 * for the about section's title and links.
 *
 * The body is at least `MIN_HEIGHT` tall, so the gradient is near its
 * final stretch from the first paint, before the projects' markup has
 * arrived, rather than squeezed into the hero and stretching as they
 * come. An estimate from below of the page's height, so it never adds
 * empty page: a window's height each for the hero and the about section,
 * and most of one per hue, as each project with its gap measures about a
 * window, on phones and wide screens alike, and there are a few more hues
 * than projects shown.
 */
const MIN_HEIGHT = (count: number) => `calc(${200 + count * 70}svh)`;

export function HueStyles({ count }: { count: number }) {
  const rules = HUE_OFFSETS.map((offset) => {
    // The gradient starts on its first hue, so the about section, just
    // below the hero, sits on about that color. Its inverse, 255 minus each
    // channel, is the same saturation and lightness turned 180°: what a
    // white exclusion blend would show there, so the title is drawn in
    // it instead of blending, and the links match it (see `About`).
    const aboutHue = (((DEFAULT_START_HUE + offset + 180) % 360) + 360) % 360;
    return `[${HUE_ATTRIBUTE}="${offset}"] {
  --page-about-color: hsl(${aboutHue}deg 50% 50%);
}`;
  });
  return (
    <>
      {HUE_OFFSETS.map((offset) => (
        <BackgroundGradient
          key={offset}
          count={count}
          hueOffset={offset}
          when={`[${HUE_ATTRIBUTE}="${offset}"]`}
          minHeight={MIN_HEIGHT(count)}
        />
      ))}
      <style>{rules.join("\n")}</style>
    </>
  );
}
