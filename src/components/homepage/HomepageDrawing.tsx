"use client";

import React from "react";

import {
  BackgroundDrawing,
  drawingNames,
  type DrawingName,
} from "@/components/background-drawing";
import { useScrollPercent } from "@/components/dimensions";

import { useEnhanced } from "@/components/panel/NoJsToggle";

import { HUE_ATTRIBUTE, HUE_OFFSETS } from "./choices";
import { usePageChoice } from "./usePageChoice";

import windowStyles from "@/components/panel/full-window-drawing.module.scss";
import styles from "./homepage.module.scss";

/**
 * The scroll-driven background drawing, filling the window: one of the
 * drawings, chosen at random on each load. Unlike the prototypes'
 * `FullWindowDrawing`, clicking doesn't change it. Decorative and random,
 * so it renders nothing on the server or while hydrating, and nothing while
 * the panel's No JS is on, matching the page without JavaScript. Its colors
 * turn with the page's chosen hue offset (see `RandomChoiceScript`).
 *
 * It only follows the scroll where its CSS sets `--drawing-scroll: on`, so
 * a media query in the homepage's Sass module can choose the screens;
 * elsewhere, on phones, it draws its first frame and stays still, sparing
 * them redrawing it on every scroll.
 */
export function HomepageDrawing() {
  const { enhanced } = useEnhanced("drawing");
  const hueOffset = Number(
    usePageChoice(HUE_ATTRIBUTE, String(HUE_OFFSETS[0])),
  );
  const ref = React.useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = React.useState(false);
  const percent = useScrollPercent(scrolls);
  // Chosen after mount so server and hydration renders are both empty.
  const [drawing, setDrawing] = React.useState<DrawingName | null>(null);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- see comment on `drawing`
    setDrawing(drawingNames[Math.floor(Math.random() * drawingNames.length)]);
  }, []);

  // Read again as the window resizes, since a media query sets it.
  const shown = enhanced && drawing !== null;
  React.useEffect(() => {
    const element = ref.current;
    if (!shown || !element) return;
    const check = () =>
      setScrolls(
        getComputedStyle(element).getPropertyValue("--drawing-scroll").trim() ===
          "on",
      );
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [shown]);

  if (!shown) return null;
  return (
    <div
      ref={ref}
      className={`${windowStyles.background} ${styles.drawing}`}
      aria-hidden="true"
    >
      <BackgroundDrawing
        drawing={drawing}
        percent={percent}
        hueOffset={hueOffset}
      />
    </div>
  );
}
