"use client";

import { useJsonFile } from "./useJsonFile";

/**
 * Named snapshots of an experiment's settings, persisted as a JSON array
 * through one of the dev-only route handlers at `endpoint`. `onLoaded` is
 * called with the stored presets once they arrive.
 */
export function usePresets<T extends { name: string }>(
  endpoint: string,
  onLoaded?: (presets: T[]) => void,
) {
  const {
    value: presets,
    loaded,
    error,
    set,
    retry,
  } = useJsonFile<T[]>(endpoint, [], onLoaded);

  // Saving under an existing name replaces that preset in place.
  const save = (preset: T) =>
    set(
      presets.some((p) => p.name === preset.name)
        ? presets.map((p) => (p.name === preset.name ? preset : p))
        : [...presets, preset],
    );

  return { presets, loaded, error, save, retry };
}
