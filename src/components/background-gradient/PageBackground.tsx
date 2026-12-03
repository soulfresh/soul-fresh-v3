import { rainbowStops } from "./gradient";

export interface PageBackgroundProps {
  /** Number of hues in the gradient, as given to `BackgroundGradient`. */
  count: number;
  /** Degrees to turn every hue by, as given to `BackgroundGradient`. */
  hueOffset?: number;
}

/**
 * Colors the page's root with the `BackgroundGradient` of the same hues
 * behind the window, so overscrolling past either end shows the color
 * there rather than white. A scroll-driven animation runs through the
 * gradient's colors as the page scrolls from top to bottom; where the
 * browser can't, it stays the top color.
 */
export function PageBackground({ count, hueOffset }: PageBackgroundProps) {
  const stops = rainbowStops(count, hueOffset);
  const keyframes = stops
    .map(({ color, percent }) => `${percent}% { background-color: ${color}; }`)
    .join(" ");
  const css = `
html { background-color: ${stops[0].color}; }
@keyframes page-background { ${keyframes} }
@supports (animation-timeline: scroll()) {
  html {
    animation: page-background linear both;
    animation-duration: auto;
    animation-timeline: scroll(root);
  }
}`;
  return <style>{css}</style>;
}
