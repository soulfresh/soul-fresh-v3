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

/**
 * About how far down the page the about section's title sits, as a
 * fraction of the page's estimated height (`MIN_HEIGHT`): a window's
 * height of hero and a little of the section's top padding above it.
 */
const ABOUT_FRACTION = (count: number) => 110 / (200 + count * 70);

export function HueStyles({ count }: { count: number }) {
  const rules = HUE_OFFSETS.map((offset) => {
    // The gradient's hue turns once down the page, so the about section's
    // title sits on about the first hue turned by its way down. The
    // inverse of that colour, 255 minus each channel, is the same
    // saturation and lightness turned 180°: what a white exclusion blend
    // shows there, and what the corner logo's blend shows over the same
    // stretch, so the title is drawn in it instead of blending, and the
    // links match it (see `About`). An estimate for the first paint;
    // `ProjectColors` measures it once enhanced.
    const aboutHue =
      (((DEFAULT_START_HUE + offset + 360 * ABOUT_FRACTION(count) + 180) %
        360) +
        360) %
      360;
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
