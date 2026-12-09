import { GRADIENT_OFF_ATTRIBUTE, rainbowGradient, rainbowStops } from "./gradient";

export interface BackgroundGradientProps {
  /** Number of hues in the gradient. */
  count: number;
  /** Degrees to turn every hue by. */
  hueOffset?: number;
  /**
   * A selector for an element in the page that picks this gradient, for a
   * page that renders one for each of several hue offsets.
   */
  when?: string;
  /**
   * A CSS length the body is at least as tall as, for a page that paints
   * before all its content has arrived: roughly the page's height, and no
   * more, so the gradient is near its final stretch from the first paint
   * rather than squeezed into the first content and stretching as the
   * rest comes.
   */
  minHeight?: string;
}

/**
 * Colours the page with a rainbow gradient (`rainbowGradient`), as the
 * body's background, so it runs the page's whole height with no element
 * of its own, and the page's content paints over it. The document's root
 * keeps its own background colour, so the gradient stays on the body
 * rather than propagating to the window: the colour of the gradient at the
 * top of the window, so overscrolling past either end shows the colour
 * there rather than white. (Chrome fills what a bounce exposes with the
 * root's background colour alone: a gradient on the root would leave it
 * white, and a blended element over it blends with nothing, so the fixed
 * nav shows a line at the page's edge either way.) A scroll-driven
 * animation runs the root through the gradient's colours as the page
 * scrolls from top to bottom; where the browser can't, it stays the top
 * colour. With `when`, only while an element in the page matches it, and
 * with `minHeight`, the body is at least that tall. White, unanimated,
 * while the root has `GRADIENT_OFF_ATTRIBUTE`, to see the drawings on
 * their own.
 */
export function BackgroundGradient({
  count,
  hueOffset = 0,
  when,
  minHeight,
}: BackgroundGradientProps) {
  const stops = rainbowStops(count, hueOffset);
  const keyframes = stops
    .map(({ color, percent }) => `${percent}% { background-color: ${color}; }`)
    .join(" ");
  const root = when ? `html:has(${when})` : "html";
  // Named by the offset, so each of several has its own.
  const name = `page-background-${hueOffset}`;
  const css = `
${root} { background-color: ${stops[0].color}; }
${root} body { background-image: ${rainbowGradient(count, hueOffset)};${minHeight ? ` min-height: ${minHeight};` : ""} }
@keyframes ${name} { ${keyframes} }
@supports (animation-timeline: scroll()) {
  ${root} {
    animation: ${name} linear both;
    animation-duration: auto;
    animation-timeline: scroll(root);
  }
}
${root}[${GRADIENT_OFF_ATTRIBUTE}] { background-color: #fff; animation: none; }
${root}[${GRADIENT_OFF_ATTRIBUTE}] body { background-image: none; }`;
  return <style>{css}</style>;
}
