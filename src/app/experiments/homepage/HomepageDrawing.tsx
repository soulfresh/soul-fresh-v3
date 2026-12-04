"use client";

import { FullWindowDrawing } from "../FullWindowDrawing";
import { useEnhanced } from "../NoJsToggle";

import { HUE_ATTRIBUTE, HUE_OFFSETS } from "./choices";
import { usePageChoice } from "./usePageChoice";

/**
 * The scroll-driven background drawing. Decorative and random, so it renders
 * nothing on the server or while hydrating, and nothing while the panel's
 * No JS is on, matching the page without JavaScript. Its colors turn with
 * the page's chosen hue offset (see `RandomChoiceScript`).
 */
export function HomepageDrawing() {
  const { enhanced } = useEnhanced();
  const hueOffset = Number(
    usePageChoice(HUE_ATTRIBUTE, String(HUE_OFFSETS[0])),
  );
  if (!enhanced) return null;
  return <FullWindowDrawing hueOffset={hueOffset} />;
}
