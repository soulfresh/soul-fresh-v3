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
// Space between the title and the video, in ems of the title's size. The
// title pads itself by this rather than the layout spacing it, so the
// letters can wait exactly far enough down to be hidden behind the video.
const GAP = 0.25;
// How much of the video must be in view before the title rises.
const VIDEO_IN_VIEW = 0.8;

/**
 * A project's name as a heading, drawn as Cal Sans letter paths. The SVG
 * is sized in ems, so it scales with the font size the heading sets, and
 * shrinks to fit a narrower container. The name is in the heading as hidden
 * text, so assistive tech, search and translation read it as text.
 *
 * Without JavaScript, or with reduced motion, the title is at rest. Once
 * `enhanced`, its letters wait below, behind the video, and stretch up from
 * under the video's top edge once `VIDEO_IN_VIEW` of the video (the element
 * with the id `videoId`) is in view, with `motion`, as home's tagline lines
 * rise, and back down when the video drops below the bottom of the window.
 * The CSS clips the title at the video's top edge.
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
  // Far enough down that the tops of the letters are below the video's top.
  // A long name's SVG shrinks to fit, and the distance with it, but the
  // gap doesn't, so allow twice the gap: enough down to half size.
  const shown = useRisingLine(
    videoRef,
    glyphs,
    HEIGHT + 2 * GAP * EM,
    rises,
    motion,
    VIDEO_IN_VIEW,
  );

  return (
    <h2
      className={className ? `${styles.title} ${className}` : styles.title}
      style={{ "--title-gap": `${GAP}em` } as React.CSSProperties}
    >
      <span className={styles.visuallyHidden}>{name}</span>
      <svg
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

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
