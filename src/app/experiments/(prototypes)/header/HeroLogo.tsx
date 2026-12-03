"use client";

import React from "react";

import { placeLogo, type Logo } from "@/logos";

import { Word } from "./LogoWord";
import {
  cornerTransform,
  entranceDistances,
  logoFrame,
  type LogoGeometry,
} from "./logoMotion";
import type { PhaseSettings } from "./PhaseControls";
import type { Timeline } from "./useTimeline";

/** Where the logo rests in the window, and where it moves, once mounted. */
interface Stage {
  /** The top-left of the heading's box at the top of the page, in CSS px. */
  left: number;
  top: number;
  /** CSS px per logo unit. */
  scale: number;
  geometry: LogoGeometry;
}

/**
 * The large logo, as the page's heading. CSS sizes the heading's box from
 * the logo's proportions. At rest, and without JavaScript, `children` (every
 * saved logo, from the server) fill that box and scroll away with it,
 * showing the one an ancestor's `data-logo` names, which should be `logo`.
 *
 * Once `enhanced`, the resting logo is hidden, keeping its space, and an SVG
 * fixed over the whole window draws the logo instead, in CSS px with no
 * viewBox, so the letters have the window to stretch across. Its home is
 * where the heading's box is when the page is scrolled to the top, and it
 * holds there as the page scrolls. The logo stretches in from offscreen,
 * then into the header logo's place (`corner`) once the page scrolls past
 * the CSS `--logo-switch`, and back out above it. `switchRef`'s height is that distance, as CSS resolves it.
 * The two moves' timelines come from outside, so the settings panel can
 * scrub them.
 */
export function HeroLogo({
  logo,
  entrance: entranceSettings,
  corner: cornerSettings,
  entranceTimeline: entrance,
  cornerTimeline: corner,
  enhanced,
  cornerRef,
  headerLayout,
  switchRef,
  onCornerChange,
  className,
  svgClassName,
  children,
}: {
  logo: Logo;
  entrance: PhaseSettings;
  corner: PhaseSettings;
  /** Each lasting its phase's `phaseSeconds`. */
  entranceTimeline: Timeline;
  cornerTimeline: Timeline;
  /** Mounted, so the logo can be fixed and animated. */
  enhanced: boolean;
  /** The header logo, whose place the logo moves to. */
  cornerRef: React.RefObject<Element | null>;
  /**
   * Changes whenever the header logo moves without changing size, which
   * no ResizeObserver sees, so its place is measured again.
   */
  headerLayout?: unknown;
  /** An element as tall as the scroll distance to the logo switch. */
  switchRef: React.RefObject<HTMLElement | null>;
  /** Called with whether the logo has finished moving into the corner. */
  onCornerChange: (inCorner: boolean) => void;
  className?: string;
  /** For the fixed SVG drawn once enhanced. */
  svgClassName?: string;
  /** The logo at rest: every saved logo (`LogoChoice`). */
  children: React.ReactNode;
}) {
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);
  const [stage, setStage] = React.useState<Stage | null>(null);
  const placed = React.useMemo(() => placeLogo(logo), [logo]);
  const { x1, y1, x2, y2 } = placed.bounds;

  // Which side of the switch the page is scrolled to. Only crossing it plays
  // the corner move, so scrolling further either way doesn't restart it.
  const pastSwitch = React.useRef(false);

  // Measured before paint, so the fixed SVG never draws unplaced.
  React.useLayoutEffect(() => {
    const heading = headingRef.current;
    const svg = svgRef.current;
    const header = cornerRef.current;
    if (!enhanced || !heading || !svg || !header) return;
    const update = () => {
      const box = heading.getBoundingClientRect();
      // The fixed SVG is the window.
      const view = svg.getBoundingClientRect();
      const target = header.getBoundingClientRect();
      const left = box.left + window.scrollX;
      const top = box.top + window.scrollY;
      const scale = box.width / (x2 - x1);
      // Window px to logo units.
      const x = (px: number) => (px - left) / scale + x1;
      const y = (px: number) => (px - top) / scale + y1;
      setStage({
        left,
        top,
        scale,
        geometry: {
          ...entranceDistances(placed, x(view.left), y(view.bottom)),
          corner: cornerTransform(placed.bounds, {
            x: x(target.left),
            y: y(target.top),
            height: target.height / scale,
          }),
        },
      });
    };
    update();
    // The heading's size follows the window's width, and its position the
    // hero's first row, which follows the window's height; the fixed SVG
    // and the fixed header logo follow the window and their CSS. Any of
    // them changing size shows up here.
    const observer = new ResizeObserver(update);
    for (const element of [heading, heading.parentElement, svg, header]) {
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [enhanced, placed, cornerRef, headerLayout, x1, y1, x2]);

  // Watch the scroll and play the corner move across the switch. A page
  // loaded past the switch starts in the corner.
  const { play: playCorner, scrub: scrubCorner } = corner;
  React.useLayoutEffect(() => {
    const marker = switchRef.current;
    if (!enhanced || !marker) return;
    const reduced = reducedMotion();
    // The scroll distance to the switch, in CSS px. It changes with the
    // font size, or the setting.
    let at = marker.offsetHeight;
    const update = (initial: boolean) => {
      const past = window.scrollY >= at;
      if (!initial && past === pastSwitch.current) return;
      pastSwitch.current = past;
      if (initial || reduced) scrubCorner(past ? 1 : 0);
      else playCorner(past ? 1 : 0);
    };
    update(true);
    const onScroll = () => update(false);
    window.addEventListener("scroll", onScroll, { passive: true });
    const observer = new ResizeObserver(() => {
      at = marker.offsetHeight;
      update(false);
    });
    observer.observe(marker);
    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [enhanced, switchRef, playCorner, scrubCorner]);

  // Enter from offscreen, unless the page starts in the corner or motion is
  // reduced. Runs after the scroll check above, which sets `pastSwitch`.
  const { replay: replayEntrance, scrub: scrubEntrance } = entrance;
  React.useLayoutEffect(() => {
    if (!enhanced) return;
    if (pastSwitch.current || reducedMotion()) scrubEntrance(1);
    else replayEntrance();
  }, [enhanced, replayEntrance, scrubEntrance]);

  const inCorner = corner.progress === 1;
  React.useEffect(() => onCornerChange(inCorner), [inCorner, onCornerChange]);

  const frame =
    stage &&
    logoFrame(
      placed,
      {
        entrance: entranceSettings,
        corner: cornerSettings,
        entranceProgress: entrance.progress,
        cornerProgress: corner.progress,
      },
      stage.geometry,
    );

  return (
    <h1
      ref={headingRef}
      className={className}
      data-enhanced={enhanced || undefined}
      style={{ aspectRatio: `${x2 - x1} / ${y2 - y1}` }}
    >
      {children}
      {enhanced && (
        <svg
          ref={svgRef}
          className={svgClassName}
          role="img"
          aria-label="Soul Fresh"
        >
          {/* Not drawn until measured. */}
          {stage && frame && (
            <g
              transform={`translate(${stage.left} ${stage.top}) scale(${stage.scale}) translate(${-x1} ${-y1})`}
            >
              <Word name="soul" glyphs={frame.soul} />
              <Word name="fresh" glyphs={frame.fresh} />
            </g>
          )}
        </svg>
      )}
    </h1>
  );
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
