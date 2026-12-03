"use client";

import React from "react";

import { calSans400, layoutText } from "@/fonts";

import { SHRINK } from "../../MorphingRect";
import { useRisingLine, type TaglineSettings } from "../header/taglineMotion";
import type { Point } from "../morph/morph";
import { OUT_SCALE } from "../reveal/revealMotion";
import { toPathData } from "../stretch/stretch";

import styles from "./project.module.scss";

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
// How much of the video at its smallest the waiting letters may fill, so
// they stay clear of its edges.
const FIT = 0.9;

/**
 * A project's name as a heading under the list's "Projects", drawn as Cal
 * Sans letter paths. The SVG is sized in ems, so it scales with the font
 * size the heading sets, and shrinks to fit a narrower container. The name
 * is in the heading as hidden text, so assistive tech, search and
 * translation read it as text.
 *
 * The heading's box covers the title and the video below it, which paints
 * over it (see the CSS). Without JavaScript, or with reduced motion, the
 * letters rest in its top left. Once `enhanced`, they wait at the centre
 * of the video (the element with the id `videoId`), behind it, shrunk to
 * fit inside it at its smallest, and stretch out to their place, growing
 * back to full size, once `VIDEO_IN_VIEW` of the video is in view, with
 * `motion`, as the header's tagline lines rise, and back when the video drops
 * below the bottom of the window. However small the video and its clip
 * get, the waiting letters stay hidden behind it, and seem to grow out
 * from behind it.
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
  // Where the letters wait, how much they shrink there, and the way from
  // there to their place, measured once laid out. Straight up from below,
  // full size, until then.
  const boxRef = React.useRef<HTMLHeadingElement>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);
  const [path, setPath] = React.useState<WaitPath>({
    angle: 270,
    distance: HEIGHT,
    shrink: 1,
    at: [width / 2, HEIGHT / 2 - TOP],
  });
  React.useEffect(() => {
    const box = boxRef.current;
    const svg = svgRef.current;
    const video = document.getElementById(videoId);
    if (!rises || !box || !svg || !video) return;
    const measure = () => {
      const next = pathFromVideo(box, svg, video, width);
      if (next) setPath(next);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(svg);
    observer.observe(video);
    return () => observer.disconnect();
  }, [rises, width, videoId]);
  const shown = useRisingLine(
    videoRef,
    glyphs,
    path.distance,
    rises,
    motion,
    VIDEO_IN_VIEW,
    path.angle,
    path.shrink,
    path.at,
  );

  return (
    <h3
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
    </h3>
  );
}

/**
 * Where the letters wait and how they get home: the point they wait at, in
 * the glyphs' units, how much they shrink there, and the direction
 * (degrees, y down) and distance from there to their place.
 */
interface WaitPath {
  at: Point;
  shrink: number;
  angle: number;
  distance: number;
}

/**
 * The letters' `WaitPath`: waiting at the centre of `video`, shrunk to fit
 * inside it at its smallest, its natural size scaled by the reveal's
 * `OUT_SCALE` and clipped by the morph's `SHRINK`, both about its centre.
 * The letters sit in `svg` (`width` units wide) at the top left of the
 * content of `box`, whose bottom is the video's. From the layout, which
 * the video's motion doesn't change.
 */
function pathFromVideo(
  box: HTMLElement,
  svg: SVGSVGElement,
  video: HTMLElement,
  width: number,
): WaitPath | undefined {
  const svgWidth = svg.clientWidth;
  if (svgWidth === 0 || video.offsetWidth === 0) return;
  // SVG units per CSS px.
  const units = width / svgWidth;
  const left = parseFloat(getComputedStyle(box).paddingLeft) || 0;
  // The video's centre, from the SVG's top left, in SVG units.
  const cx = (box.offsetWidth / 2 - left) * units;
  const cy = (box.offsetHeight - video.offsetHeight / 2) * units;
  // How far the letters' centre must travel back to it.
  const dx = cx - width / 2;
  const dy = cy - HEIGHT / 2;
  const smallest = OUT_SCALE * SHRINK * FIT * units;
  return {
    // The SVG's top is `TOP` above the baseline.
    at: [cx, cy - TOP],
    shrink: Math.min(
      1,
      (video.offsetWidth * smallest) / width,
      (video.offsetHeight * smallest) / HEIGHT,
    ),
    angle: (Math.atan2(-dy, -dx) * 180) / Math.PI,
    distance: Math.hypot(dx, dy),
  };
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
