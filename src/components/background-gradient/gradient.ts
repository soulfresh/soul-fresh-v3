const startDegrees = 90;
const saturation = 50;
const brightness = 50;
const alpha = 1;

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

/** The colors of `rainbowGradient` and where they sit, 0 to 100. */
export function rainbowStops(
  count: number,
  hueOffset = 0,
): { color: string; percent: number }[] {
  const stops: { color: string; percent: number }[] = [];
  const start = startDegrees + hueOffset;

  for (let i = 0; i < count; i++) {
    const degrees = (360 / count) * i;
    const percent = Math.round((i / count) * 100);
    const hue = (((degrees + start) % 360) + 360) % 360;
    stops.push({ color: color(hue), percent });
  }

  stops.push({ color: color(((start % 360) + 360) % 360), percent: 100 });
  return stops;
}

function color(hue: number) {
  return `hsla(${hue}, ${saturation}%, ${brightness}%, ${alpha})`;
}
