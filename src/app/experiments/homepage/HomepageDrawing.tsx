"use client";

import { FullWindowDrawing } from "../FullWindowDrawing";
import { useEnhanced } from "../NoJsToggle";

/**
 * The scroll-driven background drawing. Decorative and random, so it renders
 * nothing on the server or while hydrating, and nothing while the panel's
 * No JS is on, matching the page without JavaScript.
 */
export function HomepageDrawing() {
  const { enhanced } = useEnhanced();
  if (!enhanced) return null;
  return <FullWindowDrawing />;
}
