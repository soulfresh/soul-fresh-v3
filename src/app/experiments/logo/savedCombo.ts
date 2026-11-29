/** Stage font size in pixels when nothing else is chosen (8rem). */
export const DEFAULT_SIZE = 128;
/**
 * Gap for combos saved before the gap existed: the stage then used a fixed
 * 0.35em, about 40px at the default size.
 */
export const LEGACY_GAP = 40;
/** Google Fonts' default instance, which the stage shows when no weight is set. */
export const DEFAULT_WEIGHT = 400;

export interface SavedCombo {
  id: string;
  /** Family name for "Soul". */
  soul: string;
  /** Family name for "Fresh". */
  fresh: string;
  // Sizes and gap are in pixels. Combos saved before these existed lack
  // them; `withDefaults` fills them in.
  soulSize?: number;
  freshSize?: number;
  gap?: number;
  /** How far "Fresh" sits below its baseline position (negative is up). */
  offset?: number;
  // Weight and style have no UI yet; edit saved.json to change them.
  soulWeight?: number;
  freshWeight?: number;
  soulItalic?: boolean;
  freshItalic?: boolean;
}

/** A combo with every optional field filled in. */
export function withDefaults(combo: SavedCombo): Required<SavedCombo> {
  return {
    ...combo,
    soulSize: combo.soulSize ?? DEFAULT_SIZE,
    freshSize: combo.freshSize ?? DEFAULT_SIZE,
    gap: combo.gap ?? LEGACY_GAP,
    offset: combo.offset ?? 0,
    soulWeight: combo.soulWeight ?? DEFAULT_WEIGHT,
    freshWeight: combo.freshWeight ?? DEFAULT_WEIGHT,
    soulItalic: combo.soulItalic ?? false,
    freshItalic: combo.freshItalic ?? false,
  };
}

/** True when two combos would render identically. */
export function sameCombo(a: SavedCombo, b: SavedCombo) {
  const x = withDefaults(a);
  const y = withDefaults(b);
  return (
    x.soul === y.soul &&
    x.fresh === y.fresh &&
    x.soulSize === y.soulSize &&
    x.freshSize === y.freshSize &&
    x.gap === y.gap &&
    x.offset === y.offset &&
    x.soulWeight === y.soulWeight &&
    x.freshWeight === y.freshWeight &&
    x.soulItalic === y.soulItalic &&
    x.freshItalic === y.freshItalic
  );
}
