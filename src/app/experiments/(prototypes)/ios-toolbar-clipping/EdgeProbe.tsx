"use client";

import React from "react";

// For finding why Safari on iOS stops drawing the page behind its toolbar.
// `?probe=` adds a fixed layer over the whole window, above the page:
// - `empty`: nothing, transparent
// - `paint`: a faint red fill, unchanging
// - `top`: the fill over the top half of the window only
// - `bottom`: the fill over the bottom half only
// - `short`: the fill, stopping 150px above the window's bottom
// - `small`: the fill, in a 100px square in the bottom corner
// Full-window fills that might get past Safari's check for a bar at the
// edge:
// - `gap`: short of the top and bottom edges, by `?gap=` px, 20 by default
// - `over`: 10px past every edge
// - `narrow`: 5% short of each side
// - `opacity`: the same fill, with opacity below 1, as the drawing has
// - `blend`: the same fill, with an exclusion blend, as the logo has
// - `canvas`: a canvas, drawn once
// - `scroll`: the fill, changed from JavaScript on every scroll frame
// - `canvas-scroll`: a canvas, redrawn on every scroll frame, as the
//   drawing is
const FILL = "rgb(255 0 0 / 15%)";
const LAYER: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 1,
  pointerEvents: "none",
};

const noSubscribe = () => () => {};

export function EdgeProbe() {
  const probe = React.useSyncExternalStore(
    noSubscribe,
    () => new URLSearchParams(window.location.search).get("probe"),
    () => null,
  );
  const gap = React.useSyncExternalStore(
    noSubscribe,
    () => Number(new URLSearchParams(window.location.search).get("gap") ?? 20),
    () => 20,
  );
  switch (probe) {
    case "empty":
      return <div aria-hidden="true" style={LAYER} />;
    case "top":
      return (
        <div
          aria-hidden="true"
          style={{ ...LAYER, inset: "0 0 50%", background: FILL }}
        />
      );
    case "bottom":
      return (
        <div
          aria-hidden="true"
          style={{ ...LAYER, inset: "50% 0 0", background: FILL }}
        />
      );
    case "short":
      return (
        <div
          aria-hidden="true"
          style={{ ...LAYER, inset: "0 0 150px", background: FILL }}
        />
      );
    case "small":
      return (
        <div
          aria-hidden="true"
          style={{
            ...LAYER,
            inset: "auto 0 0 auto",
            width: 100,
            height: 100,
            background: FILL,
          }}
        />
      );
    case "gap":
      return (
        <div
          aria-hidden="true"
          style={{ ...LAYER, inset: `${gap}px 0`, background: FILL }}
        />
      );
    case "over":
      return (
        <div
          aria-hidden="true"
          style={{ ...LAYER, inset: -10, background: FILL }}
        />
      );
    case "narrow":
      return (
        <div
          aria-hidden="true"
          style={{ ...LAYER, inset: "0 5%", background: FILL }}
        />
      );
    case "paint":
      return <div aria-hidden="true" style={{ ...LAYER, background: FILL }} />;
    case "opacity":
      return (
        <div
          aria-hidden="true"
          style={{ ...LAYER, background: "rgb(255 0 0)", opacity: 0.15 }}
        />
      );
    case "blend":
      return (
        <div
          aria-hidden="true"
          style={{ ...LAYER, background: FILL, mixBlendMode: "exclusion" }}
        />
      );
    case "scroll":
      return <ScrollFill />;
    case "canvas":
      return <ProbeCanvas redraw={false} />;
    case "canvas-scroll":
      return <ProbeCanvas redraw />;
    default:
      return null;
  }
}

/** The fill, its alpha following the scroll, set from JavaScript. */
function ScrollFill() {
  const ref = React.useRef<HTMLDivElement>(null);
  useOnScroll((fraction) => {
    if (ref.current) {
      ref.current.style.background = `rgb(255 0 0 / ${5 + fraction * 20}%)`;
    }
  });
  return <div ref={ref} aria-hidden="true" style={{ ...LAYER, background: FILL }} />;
}

/**
 * A canvas filling the window, with a band drawn across it: once, or again
 * on every scroll frame, at a height following the scroll.
 */
function ProbeCanvas({ redraw }: { redraw: boolean }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const draw = React.useCallback((fraction: number) => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const { clientWidth: w, clientHeight: h } = canvas;
    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = FILL;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgb(0 0 255 / 30%)";
    ctx.fillRect(0, fraction * (h - 40), w, 40);
  }, []);
  React.useEffect(() => draw(0), [draw]);
  useOnScroll(redraw ? draw : undefined);
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ ...LAYER, width: "100%", height: "100%" }}
    />
  );
}

/** Calls `callback` with how far the page is scrolled, once per frame. */
function useOnScroll(callback: ((fraction: number) => void) | undefined) {
  React.useEffect(() => {
    if (!callback) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const root = document.documentElement;
      const scrollable = root.scrollHeight - root.clientHeight;
      callback(scrollable > 0 ? window.scrollY / scrollable : 0);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
    };
  }, [callback]);
}
