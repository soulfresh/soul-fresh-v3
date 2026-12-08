import type { NavLayout } from "@/components/header/pathGlyphs";

/**
 * The corner nav's words' height as a fraction of the corner logo's. The
 * nav passes it to the stylesheet as `--nav-ratio`, which draws the words
 * at it, and works out how far they travel from it. (Turbopack drops a
 * Sass module's `:export` block, so it can't come from the stylesheet.)
 */
export const NAV_HEIGHT = 0.5;

/**
 * The width the nav's wider word is drawn at, as a CSS length from the
 * corner logo's height, for what sits beside it (the `ThemeSwitch`). A
 * plain module, so the server page can set it.
 */
export function navWidth(layout: NavLayout) {
  const ratio = Math.max(
    layout.about.width / layout.about.top,
    layout.work.width / layout.work.top,
  );
  return `calc(var(--corner-height) * ${(NAV_HEIGHT * ratio).toFixed(4)})`;
}
