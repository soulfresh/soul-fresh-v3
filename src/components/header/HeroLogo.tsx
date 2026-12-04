"use client";

import React from "react";

import type { PlacedLogo } from "../../logos";

import { Word } from "./LogoWord";
import {
  cornerTransform,
  entranceDistances,
  logoFrame,
  type LogoGeometry,
} from "./logoMotion";
import type { PhaseSettings } from "./PhaseControls";
import { readLogo } from "./readLogo";
import type { Timeline } from "./useTimeline";
import { toPathData } from "@/components/motion/stretch";

/** Where the logo rests in the window, and where it moves, once mounted. */
interface Stage {
  /**
   * The top-left of the heading's box at the top of the page, in the fixed
   * SVG's CSS px.
   */
  left: number;
  top: number;
  /** CSS px per logo unit. */
  scale: number;
  /** The logo's letters, read from the page. */
  placed: PlacedLogo;
  geometry: LogoGeometry;
}

/**
 * The large logo, as the page's heading. At rest, and without JavaScript,
 * `children` (every saved logo, from the server) fill the heading's width
 * and scroll away with it, showing the one an ancestor's `data-logo` names,
 * whose proportions give the heading its height.
 *
 * Once `enhanced`, the resting logo is hidden, keeping its space, and an SVG
 * fixed over the whole window draws the logo instead, with the letters read
 * back from the page (see `readLogo`), so the glyph data stays out of the
 * browser's JavaScript. It's in CSS px with no viewBox, so the letters have
 * the window to stretch across. Its home is
 * where the heading's box is when the page is scrolled to the top, and it
 * holds there as the page scrolls. The logo stretches in from offscreen,
 * then into the header logo's place (`corner`) once the page scrolls past
 * the CSS `--logo-switch`, and back out above it. `switchRef`'s height is
 * that distance, as CSS resolves it. The two moves' timelines come from
 * outside, so the settings panel can scrub them. Remount it (with a `key`)
 * when `data-logo` changes, so it reads the new logo.
 *
 * Once the corner move is done, the fixed SVG is marked `data-in-corner`
 * and draws nothing, and the header shows its own logo in the same place
 * (see `CornerHeader`), so a window-sized, blended layer isn't composited
 * every frame for a logo in one corner. The heading is named directly
 * meanwhile, as the SVG that names it is hidden.
 */
export function HeroLogo({
  entrance: entranceSettings,
  corner: cornerSettings,
  entranceTimeline: entrance,
  cornerTimeline: corner,
  enhanced,
  cornerRef,
  headerLayout,
  switchRef,
  className,
  svgClassName,
  children,
}: {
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
  className?: string;
  /** For the fixed SVG drawn once enhanced. */
  svgClassName?: string;
  /** The logo at rest: every saved logo (`LogoChoice`). */
  children: React.ReactNode;
}) {
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);
  const [stage, setStage] = React.useState<Stage | null>(null);

  // Which side of the switch the page is scrolled to. Only crossing it plays
  // the corner move, so scrolling further either way doesn't restart it.
  const pastSwitch = React.useRef(false);

  // Measured before paint, so the fixed SVG never draws unplaced.
  React.useLayoutEffect(() => {
    const heading = headingRef.current;
    const svg = svgRef.current;
    const header = cornerRef.current;
    if (!enhanced || !heading || !svg || !header) return;
    const placed = readLogo(heading);
    if (!placed) return;
    const { x1, y1, x2 } = placed.bounds;
    const update = () => {
      const box = heading.getBoundingClientRect();
      // The fixed SVG is the window, less a gap at the top and bottom (see
      // `.heroMotion`), so the letters are placed from its own corner. Its
      // resolved `bottom` is its distance from the window's bottom, whether
      // the CSS sets it or its height (as a phone's toolbar collapses, the
      // SVG keeps its height and that distance grows).
      const view = svg.getBoundingClientRect();
      const { bottom: gap } = getComputedStyle(svg);
      const windowBottom = view.bottom + parseFloat(gap);
      const target = header.getBoundingClientRect();
      const left = box.left + window.scrollX;
      const top = box.top + window.scrollY;
      const scale = box.width / (x2 - x1);
      // Window px to logo units.
      const x = (px: number) => (px - left) / scale + x1;
      const y = (px: number) => (px - top) / scale + y1;
      setStage({
        left: left - view.left,
        top: top - view.top,
        scale,
        placed,
        geometry: {
          ...entranceDistances(placed, x(view.left), y(windowBottom)),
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
  }, [enhanced, cornerRef, headerLayout]);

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

  // In the corner the header's logo stands in, so there's nothing to draw.
  // The timelines' state settles at the ends of each move (see
  // `useTimeline`), so this is current whenever it matters.
  const inCorner = corner.progress === 1;

  // Draw each frame of the moves straight into the letters' paths, outside
  // React, which renders them at rest and never touches them again. Before
  // paint, so the letters are never seen at rest before they enter.
  const { current: entranceAt, subscribe: onEntrance } = entrance;
  const { current: cornerAt, subscribe: onCorner } = corner;
  React.useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!stage || !svg) return;
    const words = {
      soul: svg.querySelectorAll<SVGPathElement>('[data-word="soul"] > path'),
      fresh: svg.querySelectorAll<SVGPathElement>('[data-word="fresh"] > path'),
    };
    const draw = () => {
      // Hidden in the corner (see `.heroMotion`); drawn again on the way out.
      if (cornerAt() === 1) return;
      const frame = logoFrame(
        stage.placed,
        {
          entrance: entranceSettings,
          corner: cornerSettings,
          entranceProgress: entranceAt(),
          cornerProgress: cornerAt(),
        },
        stage.geometry,
      );
      for (const word of ["soul", "fresh"] as const) {
        frame[word].forEach((glyph, i) => {
          words[word][i]?.setAttribute("d", toPathData(glyph.shape));
        });
      }
    };
    draw();
    const unsubscribes = [onEntrance(draw), onCorner(draw)];
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  }, [
    stage,
    entranceSettings,
    cornerSettings,
    entranceAt,
    cornerAt,
    onEntrance,
    onCorner,
  ]);

  return (
    <h1
      ref={headingRef}
      className={className}
      data-enhanced={enhanced || undefined}
      aria-label={enhanced && inCorner ? "Soul Fresh" : undefined}
    >
      {children}
      {enhanced && (
        <svg
          ref={svgRef}
          className={svgClassName}
          role="img"
          aria-label="Soul Fresh"
          data-in-corner={inCorner || undefined}
        >
          {/* Not drawn until measured. The letters at rest; the moves draw
              into their paths (see above). */}
          {stage && (
            <g
              transform={`translate(${stage.left} ${stage.top}) scale(${stage.scale}) translate(${-stage.placed.bounds.x1} ${-stage.placed.bounds.y1})`}
            >
              <Word name="soul" glyphs={stage.placed.soul} />
              <Word name="fresh" glyphs={stage.placed.fresh} />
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
