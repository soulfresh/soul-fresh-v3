"use client";

import React from "react";

import { useEnhanced } from "@/components/panel/NoJsToggle";
import { parseGlyphs, type TitleLayout } from "@/components/header/pathGlyphs";
import { useRisingLine, type TaglineSettings } from "@/components/header/taglineMotion";
import { toPathData } from "@/components/motion/stretch";

import styles from "./about.module.scss";

// Layout units per em, as `layoutAboutTitle` lays it out.
const EM = 100;

/**
 * The about section's title as a heading, drawn as Cal Sans letter paths,
 * white with an exclusion blend. The SVG is sized in ems, so it scales with the font size
 * the heading sets. The title is in the heading as hidden text, so assistive
 * tech, search and translation read it as text.
 *
 * Without JavaScript, or with reduced motion, the letters rest in place.
 * Once enhanced, they wait behind the white of the text below (the element
 * with the id `behindId`, which paints over the title), and rise out from
 * behind it into place with `motion`, as the header's tagline lines do,
 * once the title is fully in view, and drop back when it goes below the
 * bottom of the window. The SVG doesn't clip them, so they show as soon as
 * they clear the white.
 */
export function AboutTitle({
  title,
  layout,
  behindId,
  motion,
  className,
}: {
  title: string;
  /**
   * What the letters wait behind: an inline element with a background,
   * whose top edge they rise from.
   */
  behindId: string;
  /** The title's letters, laid out on the server (`layoutAboutTitle`). */
  layout: TitleLayout;
  /** The rise; its size and position are ignored. */
  motion: TaglineSettings;
  className?: string;
}) {
  const glyphs = React.useMemo(() => parseGlyphs(layout.glyphs), [layout]);
  // The box runs from the tallest letter, or the cap height if that's
  // higher, to the descender.
  const { width, top, bottom } = layout;
  const height = top + bottom;
  const { enhanced } = useEnhanced("about");
  // Only read once enhanced, which is never on the server.
  const rises = enhanced && !reducedMotion();
  const ref = React.useRef<SVGSVGElement>(null);
  // How far below their place the letters wait, in the glyphs' units: far
  // enough that their tops are under the top of the white, measured once
  // laid out, before the first paint, so they never show below the title.
  // A box's height until then.
  const [distance, setDistance] = React.useState(height);
  React.useLayoutEffect(() => {
    const svg = ref.current;
    const behind = document.getElementById(behindId);
    if (!rises || !svg || !behind?.parentElement) return;
    const measure = () => {
      if (svg.clientWidth === 0) return;
      // SVG units per CSS px.
      const units = width / svg.clientWidth;
      const gap =
        behind.getBoundingClientRect().top - svg.getBoundingClientRect().top;
      setDistance(Math.max(height, gap * units));
    };
    measure();
    // An inline element has no box to observe, so watch its parent.
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    observer.observe(behind.parentElement);
    return () => observer.disconnect();
  }, [rises, behindId, width, height]);
  // Rendered at rest; the rise draws into the paths itself.
  useRisingLine({
    watch: ref,
    svg: ref,
    glyphs,
    slot: distance,
    rises,
    settings: motion,
  });

  return (
    <h2 className={className ? `${styles.title} ${className}` : styles.title}>
      <span className={styles.visuallyHidden}>{title}</span>
      <svg
        ref={ref}
        viewBox={`0 ${-top} ${width} ${height}`}
        aria-hidden="true"
        style={{
          width: `${width / EM}em`,
          aspectRatio: `${width} / ${height}`,
        }}
      >
        {glyphs.map((glyph, i) => (
          <path key={i} data-char={glyph.char} d={toPathData(glyph.shape)} />
        ))}
      </svg>
    </h2>
  );
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
