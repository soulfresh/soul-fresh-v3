import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  type SavedCombo,
  withDefaults,
} from "../../src/app/experiments/logo/savedCombo";
import type { FontConfig } from "./types";

/** Logos saved by the logo experiment's dev-only route handler. */
export const savedPath = path.resolve(
  __dirname,
  "..",
  "..",
  "src",
  "app",
  "experiments",
  "logo",
  "saved.json",
);

/** Every saved combo with its defaults filled in. */
export async function readSavedCombos(): Promise<Required<SavedCombo>[]> {
  const combos = JSON.parse(await readFile(savedPath, "utf8")) as SavedCombo[];
  return combos.map(withDefaults);
}

/**
 * One config per distinct family, weight and style the saved logos use,
 * with the default character set.
 */
export function savedFontConfigs(combos: Required<SavedCombo>[]): FontConfig[] {
  const configs = new Map<string, FontConfig>();
  for (const combo of combos) {
    for (const [family, weight, italic] of [
      [combo.soul, combo.soulWeight, combo.soulItalic],
      [combo.fresh, combo.freshWeight, combo.freshItalic],
    ] as const) {
      const key = `${family}|${weight}|${italic}`;
      if (!configs.has(key)) configs.set(key, { family, weight, italic });
    }
  }
  return [...configs.values()];
}
