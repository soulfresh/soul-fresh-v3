"use client";

import React from "react";

import { useCssFlag } from "@/components/motion/useCssFlag";
import { useEnhanced } from "@/components/panel/NoJsToggle";
import { parseGlyphs, type TitleLayout } from "@/components/header/pathGlyphs";
import {
  useRisingLine,
  type TaglineSettings,
} from "@/components/header/taglineMotion";
import { toPathData } from "@/components/motion/stretch";

import styles from "./about.module.scss";

// Layout units per em, as `layoutAboutTitle` lays it out.
const EM = 100;
// How far the watched block has faded in before the title rises, and
// below which it drops back. Short of 1: the fade chases the scroll and
// only settles at 1 a few tenths of a second after it looks there.
const FADED_IN = 0.95;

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
 * once the block with the id `watchId` has all but faded in (its
 * `--details-lift`, which `DetailsFade` sets, reaches `FADED_IN`; see
 * `AboutMotion`), and drop back as soon as it fades below that. Where
 * the block's CSS keeps the fade off (`--details-fade`), on small screens,
 * they rise once the block is fully in view instead, and drop back when
 * it goes below the bottom of the window. The SVG doesn't clip them, so
 * they show as soon as they clear the white; they also fade in with the
 * rise, from nothing as it starts to full as it lands, and back out as
 * they drop, so what shows past the white is faint.
 */
export function AboutTitle({
  title,
  layout,
  behindId,
  watchId,
  motion,
  className,
}: {
  title: string;
  /**
   * What the letters wait behind: an inline element with a background,
   * whose top edge they rise from.
   */
  behindId: string;
  /** The block whose fade, or place on screen, plays the rise. */
  watchId: string;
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
  // Whether the block fades, so its fade plays the rise; otherwise its
  // place on screen does, through the rise's own observer, which watches
  // the block through one ref, or nothing through an empty one. The block
  // is elsewhere in the section, so find it by id. Declared before the
  // rise, so this effect runs first and the rise can watch it.
  const fades = useCssFlag(watchId, "--details-fade");
  const blockRef = React.useRef<Element | null>(null);
  const noneRef = React.useRef<Element | null>(null);
  React.useEffect(() => {
    blockRef.current = document.getElementById(watchId);
  }, [watchId]);
  const watchRef = fades ? noneRef : blockRef;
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
  const timeline = useRisingLine({
    watch: watchRef,
    svg: ref,
    glyphs,
    slot: distance,
    rises,
    settings: motion,
  });
  // Played by the block's fade: in once it's `FADED_IN`, and back as soon
  // as it's below that. `DetailsFade` writes the lift to the block's
  // style on every frame it changes, so a mutation observer sees each
  // change without polling. The lift is gone while the fade is off, far
  // from the screen, which counts as faded.
  const { play } = timeline;
  React.useEffect(() => {
    const block = document.getElementById(watchId);
    if (!rises || !fades || !block) return;
    let shown = false;
    const check = () => {
      const lift = parseFloat(block.style.getPropertyValue("--details-lift"));
      const full = lift >= FADED_IN;
      if (full === shown) return;
      shown = full;
      play(full ? 1 : 0);
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(block, { attributes: true, attributeFilter: ["style"] });
    return () => observer.disconnect();
  }, [rises, fades, watchId, play]);
  // The fade, written to the SVG on every frame of the rise, outside
  // React, as the rise draws the letters. Full at rest and without a
  // rise.
  const { subscribe, current } = timeline;
  React.useEffect(() => {
    const svg = ref.current;
    if (!rises || !svg) return;
    const fade = (progress: number) => {
      svg.style.opacity = `${progress}`;
    };
    fade(current());
    const unsubscribe = subscribe(fade);
    return () => {
      unsubscribe();
      svg.style.removeProperty("opacity");
    };
  }, [rises, subscribe, current]);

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
