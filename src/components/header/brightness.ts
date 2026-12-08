import {
  drawingOpacityProperty,
  type DrawingName,
} from "@/components/background-drawing/drawings";
import {
  BRIGHTNESS_PROPERTY,
  SATURATION_PROPERTY,
} from "@/components/background-gradient";

import brightness from "./brightness.json";
import type { BrightnessPreset, Colouring } from "./settings";

/**
 * The background gradient's saturation and brightness presets saved from
 * the header prototype's settings panel. A plain module, like `hues.ts`,
 * so the server page can read them too.
 */
export const BRIGHTNESS_PRESETS = brightness as BrightnessPreset[];

/**
 * The custom properties that apply a colouring to a page, on an ancestor
 * of everything that reads them, the document's root for the window's
 * background: the gradient's saturation and brightness, the tagline's
 * blend, drawn white so the blend shows, the projects' years' colour,
 * blend and opacity (see `ProjectYears`), the background drawings'
 * opacities (`drawingOpacityProperty`), and `--ui-color`, for controls
 * drawn over the page: white on dark gradients, near black otherwise.
 */
export function brightnessVars(colouring: Colouring): Record<string, string> {
  const { saturation, brightness, taglineBlend, yearsOpacity } = colouring;
  const drawings = Object.entries(colouring.drawingOpacity ?? {}).map(
    ([name, opacity]) => [drawingOpacityProperty(name as DrawingName), String(opacity)],
  );
  return {
    [SATURATION_PROPERTY]: `${saturation}%`,
    [BRIGHTNESS_PROPERTY]: `${brightness}%`,
    ...(taglineBlend && {
      "--tagline-blend": taglineBlend,
      "--tagline-fill": "#fff",
    }),
    ...(colouring.yearsColor && { "--years-color": colouring.yearsColor }),
    ...(colouring.yearsBlend && { "--years-blend": colouring.yearsBlend }),
    ...(yearsOpacity !== undefined && {
      "--years-opacity": String(yearsOpacity),
    }),
    ...Object.fromEntries(drawings),
    "--ui-color": brightness < 50 ? "#fff" : "#111",
  };
}
