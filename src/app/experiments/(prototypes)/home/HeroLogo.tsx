"use client";

import React from "react";

import { placeLogo, type Logo } from "@/logos";

import { Word } from "./LogoMark";

/** Where the logo sits in the window, in CSS px. */
interface Placement {
  /** The top-left of the heading's box at the top of the page. */
  left: number;
  top: number;
  /** CSS px per logo unit. */
  scale: number;
}

/**
 * The large logo, as the page's heading. CSS sizes the heading's box from
 * the logo's proportions, and without JavaScript the SVG fills that box and
 * scrolls away with it.
 *
 * Once mounted, the SVG is fixed over the whole window, in CSS px with no
 * viewBox, so the letters have the window to stretch across. It draws the
 * logo where the heading's box is when the page is scrolled to the top, and
 * holds it there as the page scrolls.
 */
export function HeroLogo({
  logo,
  className,
  svgClassName,
}: {
  logo: Logo;
  className?: string;
  svgClassName?: string;
}) {
  const ref = React.useRef<HTMLHeadingElement>(null);
  const [placement, setPlacement] = React.useState<Placement | null>(null);
  const placed = placeLogo(logo);
  const { x1, y1, x2, y2 } = placed.bounds;
  const width = x2 - x1;

  React.useEffect(() => {
    const heading = ref.current;
    if (!heading) return;
    const update = () => {
      const rect = heading.getBoundingClientRect();
      setPlacement({
        left: rect.left + window.scrollX,
        top: rect.top + window.scrollY,
        scale: rect.width / width,
      });
    };
    // The heading's size follows the window's width, and its position the
    // hero's first row, which follows the window's height. Either shows up
    // as one of these changing size.
    const observer = new ResizeObserver(update);
    observer.observe(heading);
    if (heading.parentElement) observer.observe(heading.parentElement);
    return () => observer.disconnect();
  }, [width]);

  return (
    <h1
      ref={ref}
      className={className}
      style={{ aspectRatio: `${width} / ${y2 - y1}` }}
    >
      <svg
        className={svgClassName}
        data-fixed={placement ? true : undefined}
        // Fitted to the letters until placed; then CSS px.
        viewBox={
          placement
            ? undefined
            : [x1, y1, width, y2 - y1].map((n) => n.toFixed(2)).join(" ")
        }
        role="img"
        aria-label="Soul Fresh"
      >
        <g
          transform={
            placement
              ? `translate(${placement.left} ${placement.top}) scale(${placement.scale}) translate(${-x1} ${-y1})`
              : undefined
          }
        >
          <Word name="soul" glyphs={placed.soul} />
          <Word name="fresh" glyphs={placed.fresh} />
        </g>
      </svg>
    </h1>
  );
}
