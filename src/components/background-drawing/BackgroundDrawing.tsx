"use client";

import React from "react";

import {
  drawingOpacityProperty,
  drawings,
  type DrawingName,
} from "./drawings";
import styles from "./background-drawing.module.scss";

/**
 * The most device pixels per CSS pixel the canvas is drawn at. The drawings
 * are faint line art, which looks the same at 2 as at a phone's 3, and a
 * window-sized canvas at 3 is over twice the pixels to draw and composite.
 */
const MAX_DPR = 2;

export interface BackgroundDrawingProps {
  drawing: DrawingName;
  /** 0–1 progress value driving the drawing. */
  percent: number;
  /** Degrees to turn the drawing's colors by. */
  hueOffset?: number;
  className?: string;
  /**
   * Inline styles for the canvas. Set `opacity` or `--drawing-opacity`
   * here to override the drawing's opacity: its own, unless an ancestor
   * sets its `drawingOpacityProperty`.
   */
  style?: React.CSSProperties;
  onClick?: React.MouseEventHandler<HTMLCanvasElement>;
}

/**
 * Renders a single drawing on a canvas that fills its parent. Give the
 * parent a size; the canvas buffer follows it (scaled for high-DPI screens).
 */
export function BackgroundDrawing({
  drawing,
  percent,
  hueOffset = 0,
  className,
  style,
  onClick,
}: BackgroundDrawingProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [size, setSize] = React.useState({ width: 0, height: 0 });

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  React.useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    // Hidden (e.g. display: none) or not measured yet.
    if (!canvas || !ctx || size.width === 0 || size.height === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const bufferW = Math.round(size.width * dpr);
    const bufferH = Math.round(size.height * dpr);
    if (canvas.width !== bufferW || canvas.height !== bufferH) {
      canvas.width = bufferW;
      canvas.height = bufferH;
    }
    // Drawings work in CSS pixels.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawings[drawing].draw(ctx, size.width, size.height, percent, hueOffset);
  }, [drawing, percent, hueOffset, size]);

  return (
    <canvas
      ref={canvasRef}
      className={className ? `${styles.canvas} ${className}` : styles.canvas}
      style={
        {
          "--drawing-opacity": `var(${drawingOpacityProperty(drawing)}, ${drawings[drawing].opacity})`,
          ...style,
        } as React.CSSProperties
      }
      onClick={onClick}
    />
  );
}
