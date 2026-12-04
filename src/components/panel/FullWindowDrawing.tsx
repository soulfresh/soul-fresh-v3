"use client";

import { DrawingSwitcher } from "@/components/background-drawing";
import { useScrollPercent } from "@/components/dimensions";

import styles from "./full-window-drawing.module.scss";

/**
 * The home page's scroll-driven background drawing, filling the whole
 * window rather than the home page's right-hand panel. Clicking it cycles
 * the drawing, unless `index` chooses it.
 */
export function FullWindowDrawing({
  index,
  hueOffset,
}: {
  index?: number;
  /** Degrees to turn the drawings' colors by. */
  hueOffset?: number;
}) {
  const percent = useScrollPercent();
  return (
    <div
      className={styles.background}
      data-clickable={index === undefined || undefined}
      aria-hidden="true"
    >
      <DrawingSwitcher percent={percent} index={index} hueOffset={hueOffset} />
    </div>
  );
}
