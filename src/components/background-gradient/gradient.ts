const startDegrees = 90;

/**
 * The gradient's saturation and brightness (HSL lightness), as percentages,
 * and the custom properties that override them. Every color the gradient
 * emits reads the properties with these defaults, so setting them on the
 * page (the homepage's panel does, in development) recolors the gradient,
 * the window's background behind it and its scroll keyframes without
 * regenerating any CSS. `rainbowColorAt` uses the defaults only.
 */
export const GRADIENT_SATURATION = 50;
export const GRADIENT_BRIGHTNESS = 50;
export const SATURATION_PROPERTY = "--gradient-saturation";
export const BRIGHTNESS_PROPERTY = "--gradient-brightness";

/**
 * An attribute on the document's root that hides the `BackgroundGradient`
 * and the `PageBackground`, leaving white, to see the drawings on their
 * own. A settings panel's `GradientToggle` sets it, in development.
 */
export const GRADIENT_OFF_ATTRIBUTE = "data-gradient-off";

/**
 * A top-to-bottom gradient with `count` hues spread evenly around the color
 * wheel, ending on the first color so it loops back to where it started.
 * `hueOffset` turns every hue that many degrees.
 */
export function rainbowGradient(count: number, hueOffset = 0): string {
  const stops = rainbowStops(count, hueOffset).map(
    ({ color, percent }) => `${color} ${percent}%`,
  );
  return `linear-gradient(180deg, ${stops.join(", ")})`;
}

interface Stop {
  color: string;
  hue: number;
  percent: number;
}

/** The colors of `rainbowGradient`, their hues, and where they sit, 0 to 100. */
export function rainbowStops(count: number, hueOffset = 0): Stop[] {
  const stops: Stop[] = [];
  const start = startDegrees + hueOffset;

  for (let i = 0; i < count; i++) {
    const degrees = (360 / count) * i;
    const percent = Math.round((i / count) * 100);
    const hue = (((degrees + start) % 360) + 360) % 360;
    stops.push({ color: color(hue), hue, percent });
  }

  const hue = ((start % 360) + 360) % 360;
  stops.push({ color: color(hue), hue, percent: 100 });
  return stops;
}

/**
 * The color of `rainbowGradient` at `fraction` of the way down it, 0 to 1,
 * as sRGB channels, 0 to 255, at the default saturation and brightness.
 * Mixed in sRGB between the stops either side, as the browser draws it.
 */
export function rainbowColorAt(
  count: number,
  hueOffset: number,
  fraction: number,
): [number, number, number] {
  const stops = rainbowStops(count, hueOffset);
  const percent = Math.min(100, Math.max(0, fraction * 100));
  const after = stops.findIndex((stop) => stop.percent >= percent);
  const to = stops[Math.max(after, 0)];
  const from = stops[Math.max(after - 1, 0)];
  const span = to.percent - from.percent;
  const t = span > 0 ? (percent - from.percent) / span : 0;
  const a = hslToRgb(
    from.hue,
    GRADIENT_SATURATION / 100,
    GRADIENT_BRIGHTNESS / 100,
  );
  const b = hslToRgb(to.hue, GRADIENT_SATURATION / 100, GRADIENT_BRIGHTNESS / 100);
  return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as [
    number,
    number,
    number,
  ];
}

function color(hue: number) {
  const s = `var(${SATURATION_PROPERTY}, ${GRADIENT_SATURATION}%)`;
  const l = `var(${BRIGHTNESS_PROPERTY}, ${GRADIENT_BRIGHTNESS}%)`;
  return `hsl(${hue} ${s} ${l})`;
}

// CSS's HSL to sRGB, with saturation and lightness 0 to 1.
function hslToRgb(hue: number, s: number, l: number) {
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [channel(0), channel(8), channel(4)];
}
