"use client";

import React from "react";

import {
  BackgroundDrawing,
  drawingNames,
  type DrawingName,
} from "@/components/background-drawing";
import { useScrollPercent } from "@/components/dimensions";

import { useEnhanced } from "../NoJsToggle";

import { HUE_ATTRIBUTE, HUE_OFFSETS } from "./choices";
import { usePageChoice } from "./usePageChoice";

import styles from "../full-window-drawing.module.scss";

/**
 * The scroll-driven background drawing, filling the window: one of the
 * drawings, chosen at random on each load. Unlike the prototypes'
 * `FullWindowDrawing`, clicking doesn't change it. Decorative and random,
 * so it renders nothing on the server or while hydrating, and nothing while
 * the panel's No JS is on, matching the page without JavaScript. Its colors
 * turn with the page's chosen hue offset (see `RandomChoiceScript`).
 */
export function HomepageDrawing() {
  const { enhanced } = useEnhanced("drawing");
  const hueOffset = Number(
    usePageChoice(HUE_ATTRIBUTE, String(HUE_OFFSETS[0])),
  );
  const percent = useScrollPercent();
  // Chosen after mount so server and hydration renders are both empty.
  const [drawing, setDrawing] = React.useState<DrawingName | null>(null);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- see comment on `drawing`
    setDrawing(drawingNames[Math.floor(Math.random() * drawingNames.length)]);
  }, []);

  if (!enhanced || !drawing) return null;
  return (
    <div className={styles.background} aria-hidden="true">
      <BackgroundDrawing
        drawing={drawing}
        percent={percent}
        hueOffset={hueOffset}
      />
    </div>
  );
}
