"use client";

import React from "react";

import { BackgroundDrawing } from "./BackgroundDrawing";
import { drawingNames, type DrawingName } from "./drawings";

export interface DrawingSwitcherProps {
  /** 0–1 progress value passed to the current drawing. */
  percent: number;
  /**
   * Which drawing to show, counting through the shuffled order. Without it,
   * clicking the drawing moves to the next one.
   */
  index?: number;
  /** Degrees to turn the drawings' colors by. */
  hueOffset?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Shows the drawings in a random order, moving to the next one on click
 * unless `index` chooses the drawing.
 */
export function DrawingSwitcher({
  percent,
  index,
  hueOffset,
  className,
  style,
}: DrawingSwitcherProps) {
  // Shuffled after mount so server and hydration renders are both empty.
  const [order, setOrder] = React.useState<DrawingName[] | null>(null);
  const [ownIndex, setOwnIndex] = React.useState(0);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- see comment on `order`
    setOrder(shuffle(drawingNames));
  }, []);

  if (!order) return null;

  return (
    <BackgroundDrawing
      drawing={order[(index ?? ownIndex) % order.length]}
      percent={percent}
      hueOffset={hueOffset}
      className={className}
      style={style}
      onClick={
        index === undefined
          ? () => setOwnIndex((i) => (i + 1) % order.length)
          : undefined
      }
    />
  );
}

function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
