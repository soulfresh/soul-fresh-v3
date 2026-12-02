"use client";

import React from "react";

import { calSans400, layoutText } from "@/fonts";

import { useRisingLine, type TaglineSettings } from "../intro/taglineMotion";
import { toPathData } from "../stretch/stretch";

import styles from "./details.module.scss";

const FONT = calSans400;
// Layout units per em. Paths are rounded to 0.01 units, so this keeps the
// outlines precise.
const EM = 100;
// The box runs from the cap height to the descender, so every title is the
// same height and the stretch has the same room whatever the letters.
// Font data is y down, so the descender is below the baseline already.
const TOP = (FONT.capHeight / FONT.unitsPerEm) * EM;
const BOTTOM = (FONT.descender / FONT.unitsPerEm) * EM;
const HEIGHT = TOP + BOTTOM;
// Space between the title and the video, in ems of the title's size.
const GAP = 0.25;
// How much of the video must be in view before the title rises.
const VIDEO_IN_VIEW = 0.8;

/**
 * A project's name as a heading, drawn as Cal Sans letter paths. The SVG
 * is sized in ems, so it scales with the font size the heading sets, and
 * shrinks to fit a narrower container. The name is in the heading as hidden
 * text, so assistive tech, search and translation read it as text.
 *
 * The heading's box covers the title and the video below it, which paints
 * over it (see the CSS). Without JavaScript, or with reduced motion, the
 * letters rest in its top left. Once `enhanced`, they wait at its centre,
 * behind the video, and stretch out to their place once `VIDEO_IN_VIEW` of
 * the video (the element with the id `videoId`) is in view, with `motion`,
 * as home's tagline lines rise, and back when the video drops below the
 * bottom of the window. Whatever shape the video's morph clips it to, the
 * letters seem to grow out from behind it.
 */
export function ProjectTitle({
  name,
  videoId,
  motion,
  enhanced,
  className,
}: {
  name: string;
  videoId: string;
  /** The rise; its size and position are ignored. */
  motion: TaglineSettings;
  enhanced: boolean;
  className?: string;
}) {
  const { glyphs, width } = React.useMemo(() => {
    const laid = layoutText(FONT, name, { size: EM });
    return { glyphs: laid.glyphs, width: Math.round(laid.width * 100) / 100 };
  }, [name]);
  // Only read once enhanced, which is never on the server.
  const rises = enhanced && !reducedMotion();
  // The video is the title's sibling's, so find it by id. Declared before
  // the rise, so this effect runs first and the rise can watch it.
  const videoRef = React.useRef<Element | null>(null);
  React.useEffect(() => {
    videoRef.current = document.getElementById(videoId);
  }, [videoId]);
  // The way from the box's centre to the letters' place, measured once laid
  // out. Straight up from below until then.
  const boxRef = React.useRef<HTMLHeadingElement>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);
  const [path, setPath] = React.useState({ angle: 270, distance: HEIGHT });
  React.useEffect(() => {
    const box = boxRef.current;
    const svg = svgRef.current;
    if (!rises || !box || !svg) return;
    const measure = () => {
      const next = pathFromCentre(box, svg, width);
      if (next) setPath(next);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(svg);
    return () => observer.disconnect();
  }, [rises, width]);
  const shown = useRisingLine(
    videoRef,
    glyphs,
    path.distance,
    rises,
    motion,
    VIDEO_IN_VIEW,
    path.angle,
  );

  return (
    <h2
      ref={boxRef}
      className={className ? `${styles.title} ${className}` : styles.title}
      style={{ "--title-gap": `${GAP}em` } as React.CSSProperties}
    >
      <span className={styles.visuallyHidden}>{name}</span>
      <svg
        ref={svgRef}
        viewBox={`0 ${-TOP} ${width} ${HEIGHT}`}
        aria-hidden="true"
        style={{
          width: `${width / EM}em`,
          aspectRatio: `${width} / ${HEIGHT}`,
        }}
      >
        {shown.map((glyph, i) => (
          <path key={i} data-char={glyph.char} d={toPathData(glyph.shape)} />
        ))}
      </svg>
    </h2>
  );
}

/**
 * The direction (degrees, y down) and distance, in the SVG's units, from
 * the centre of `box` to the centre of the letters at rest, which sit in
 * `svg` (`width` units wide) at the top left of the box's content. From
 * the layout, which the title's scale doesn't change.
 */
function pathFromCentre(box: HTMLElement, svg: SVGSVGElement, width: number) {
  const svgWidth = svg.clientWidth;
  if (svgWidth === 0) return;
  // SVG units per CSS px.
  const units = width / svgWidth;
  const left = parseFloat(getComputedStyle(box).paddingLeft) || 0;
  // The box's centre, from the SVG's top left, in SVG units.
  const cx = (box.offsetWidth / 2 - left) * units;
  const cy = (box.offsetHeight / 2) * units;
  // How far the letters' centre must travel back to it.
  const dx = cx - width / 2;
  const dy = cy - HEIGHT / 2;
  return {
    angle: (Math.atan2(-dy, -dx) * 180) / Math.PI,
    distance: Math.hypot(dx, dy),
  };
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
