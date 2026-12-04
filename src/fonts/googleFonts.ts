/** A family at one weight and style. Missing fields mean Google's default. */
export interface FontVariant {
  family: string;
  weight?: number;
  italic?: boolean;
}

/**
 * Google Fonts stylesheet URL for each family and variant. A family wanted
 * only at the default (400 regular) is requested without axes, as the
 * picker does for the whole catalog; any other weight or italic adds an
 * `ital,wght` axis list so the browser never synthesises bold or italic.
 */
export function googleFontsUrl(fonts: Iterable<string | FontVariant>): string {
  const variants = new Map<string, Map<string, [number, number]>>();
  for (const item of fonts) {
    const { family, weight = 400, italic = false } =
      typeof item === "string" ? { family: item } : item;
    if (!variants.has(family)) variants.set(family, new Map());
    variants.get(family)!.set(`${italic ? 1 : 0},${weight}`, [italic ? 1 : 0, weight]);
  }

  // Sorted and deduplicated so the same set always gives the same URL. The
  // API wants tuples in ascending numeric order (uprights, then italics),
  // which a string sort gets wrong for weight 1000.
  const params = [...variants.keys()].sort().map((family) => {
    const name = family.replace(/ /g, "+");
    const axes = [...variants.get(family)!.values()]
      .sort(([ia, wa], [ib, wb]) => ia - ib || wa - wb)
      .map(([ital, wght]) => `${ital},${wght}`);
    const defaultOnly = axes.length === 1 && axes[0] === "0,400";
    return defaultOnly ? `family=${name}` : `family=${name}:ital,wght@${axes.join(";")}`;
  });

  return `https://fonts.googleapis.com/css2?${params.join("&")}&display=swap`;
}
