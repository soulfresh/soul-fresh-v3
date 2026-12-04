"use client";

import React from "react";

import { DrawingSwitcher } from "@/components/background-drawing";
import { useScrollPercent } from "@/components/dimensions";

const noSubscribe = () => () => {};

/**
 * The homepage's background drawing, as `FullWindowDrawing` draws it, after
 * mount, unless `?drawing=off`. With `?gap=`, it stops that many px short
 * of the window's top and bottom edges. Clicking it cycles the drawing.
 */
export function ToolbarDrawing() {
  const params = React.useSyncExternalStore(
    noSubscribe,
    () => window.location.search,
    () => null,
  );
  const percent = useScrollPercent();
  if (params === null) return null;
  const search = new URLSearchParams(params);
  if (search.get("drawing") === "off") return null;
  const gap = Number(search.get("gap") ?? 0);
  return (
    <div
      aria-hidden="true"
      style={{ position: "fixed", inset: `${gap}px 0`, cursor: "pointer" }}
    >
      <DrawingSwitcher percent={percent} />
    </div>
  );
}
