import { GRADIENT_OFF_ATTRIBUTE, rainbowStops } from "./gradient";

export interface PageBackgroundProps {
  /** Number of hues in the gradient, as given to `BackgroundGradient`. */
  count: number;
  /** Degrees to turn every hue by, as given to `BackgroundGradient`. */
  hueOffset?: number;
  /**
   * A selector for an element in the page that picks this background, for
   * a page that renders one for each of several hue offsets.
   */
  when?: string;
}

/**
 * Colors the page's root with the `BackgroundGradient` of the same hues
 * behind the window, so overscrolling past either end shows the color
 * there rather than white. A scroll-driven animation runs through the
 * gradient's colors as the page scrolls from top to bottom; where the
 * browser can't, it stays the top color. With `when`, only while an element
 * in the page matches it. White, unanimated, while the root has
 * `GRADIENT_OFF_ATTRIBUTE`, as the `BackgroundGradient` is hidden.
 */
export function PageBackground({
  count,
  hueOffset = 0,
  when,
}: PageBackgroundProps) {
  const stops = rainbowStops(count, hueOffset);
  const keyframes = stops
    .map(({ color, percent }) => `${percent}% { background-color: ${color}; }`)
    .join(" ");
  const root = when ? `html:has(${when})` : "html";
  // Named by the offset, so each of several has its own.
  const name = `page-background-${hueOffset}`;
  const css = `
${root} { background-color: ${stops[0].color}; }
@keyframes ${name} { ${keyframes} }
@supports (animation-timeline: scroll()) {
  ${root} {
    animation: ${name} linear both;
    animation-duration: auto;
    animation-timeline: scroll(root);
  }
}
${root}[${GRADIENT_OFF_ATTRIBUTE}] { background-color: #fff; animation: none; }`;
  return <style>{css}</style>;
}
