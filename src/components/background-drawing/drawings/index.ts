import { boxes } from "./boxes";
import { rotatingTriangles } from "./rotating-triangles";
import { sineWave } from "./sine-wave";
import { solidTriangles } from "./solid-triangles";
import type { DrawingDefinition, DrawingName } from "./types";

export type { DrawingDefinition, DrawingName } from "./types";

export const drawings: Record<DrawingName, DrawingDefinition> = {
  "sine-wave": sineWave,
  "rotating-boxes": boxes,
  "solid-triangles": solidTriangles,
  "rotating-triangles": rotatingTriangles,
};

export const drawingNames = Object.keys(drawings) as DrawingName[];

/**
 * The custom property a page sets, on an ancestor of the canvas, to give
 * the drawing `name` an opacity other than its own (`DrawingDefinition`'s),
 * as the homepage's themes do (see `BrightnessPreset`).
 */
export function drawingOpacityProperty(name: DrawingName) {
  return `--drawing-opacity-${name}`;
}
