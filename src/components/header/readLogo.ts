import type { PlacedGlyph, PlacedLogo } from "../../logos";

import { parsePathData } from "@/components/motion/stretch";

import { spriteId } from "./LogoWord";

/**
 * The logo the page shows around `element`, named by the nearest
 * `data-logo`, read back from the letters `LogoSprite` drew: the same
 * shapes as `placeLogo` gives, to the 0.01px the paths are rounded to. So
 * the logo can move without the glyph data in the browser's JavaScript.
 * Null if the page has no such logo.
 */
export function readLogo(element: Element): PlacedLogo | null {
  const id = element.closest<HTMLElement>("[data-logo]")?.dataset.logo;
  const group = id ? document.getElementById(spriteId(id)) : null;
  const bounds = group?.dataset.bounds?.split(" ").map(Number);
  if (!group || bounds?.length !== 4) return null;
  const [x1, y1, x2, y2] = bounds;
  return {
    bounds: { x1, y1, x2, y2 },
    soul: readWord(group, "soul"),
    fresh: readWord(group, "fresh"),
  };
}

function readWord(group: Element, name: string): PlacedGlyph[] {
  const paths = group.querySelectorAll<SVGPathElement>(
    `[data-word="${name}"] > path`,
  );
  return [...paths].map((path) => ({
    char: path.dataset.char ?? "",
    shape: parsePathData(path.getAttribute("d") ?? ""),
  }));
}
