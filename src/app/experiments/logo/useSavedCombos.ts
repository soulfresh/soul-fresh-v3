"use client";

import { type SavedCombo, sameCombo } from "./savedCombo";
import { useJsonFile } from "../useJsonFile";

export {
  DEFAULT_SIZE,
  DEFAULT_WEIGHT,
  LEGACY_GAP,
  type SavedCombo,
  withDefaults,
} from "./savedCombo";


/** Saved font combinations, persisted to saved.json. */
export function useSavedCombos() {
  const {
    value: combos,
    loaded,
    error,
    set,
    retry,
  } = useJsonFile<SavedCombo[]>(
    "/experiments/logo/saved",
    [],
  );

  const add = (combo: Omit<SavedCombo, "id">) => {
    const candidate = { id: crypto.randomUUID(), ...combo };
    if (combos.some((c) => sameCombo(c, candidate))) return;
    set([...combos, candidate]);
  };

  const remove = (id: string) => set(combos.filter((c) => c.id !== id));

  return { combos, loaded, error, add, remove, retry };
}
