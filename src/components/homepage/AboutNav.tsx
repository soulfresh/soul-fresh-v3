"use client";

import React from "react";

import type { NavLayout, TitleLayout } from "@/components/header/pathGlyphs";
import { parseGlyphs } from "@/components/header/pathGlyphs";
import type { HeaderSettings } from "@/components/header/settings";
import {
  riseSeconds,
  useStretchedLine,
} from "@/components/header/taglineMotion";
import { useTimeline } from "@/components/header/useTimeline";
import { useEnhanced } from "@/components/panel/NoJsToggle";
import { PRESET_ATTRIBUTE } from "./choices";
import { NAV_MOTION, useNavStore, type NavSettings } from "./navSettings";
import { ABOUT_ID, PROJECTS_ID } from "./sections";
import { usePageChoice } from "./usePageChoice";

import styles from "./homepage.module.scss";

// Layout units per em, as `layoutNav` lays the words out.
const EM = 100;
// The words' height as a fraction of the corner logo's. The nav passes it
// to the stylesheet as `--nav-ratio`, which draws the words at it; here it
// works out how far they travel. (Turbopack drops a Sass module's
// `:export` block, so it can't come from the stylesheet.)
const HEIGHT = 0.5;
// Seconds after the page loads before "About" enters, matching the CSS
// fade's delay (`.nav` in homepage.module.scss).
const ENTRANCE_DELAY = 1;
// Directions of travel, in degrees, y down: "About" comes down from above
// the top edge, "Work" comes in leftwards from past the right edge.
const DOWN = 90;
const LEFT = 180;

/**
 * The site's navigation, fixed in the top-right corner: a link to the
 * about section at the bottom of the page, drawn as "ABOUT" in Cal Sans
 * letter paths, and one back to the projects, drawn as "WORK". The server
 * renders "About" at rest, and without JavaScript only that shows, fading
 * in by CSS. The words take the corner logo's fill and blend.
 *
 * Once enhanced, "About" stretches down into place from above the top
 * edge, with `NAV_MOTION`, or in development whatever the settings panel
 * has chosen (`navSettings`), a moment after the page loads. When the about section scrolls into the window it
 * stretches back up and "Work" stretches in from past the right edge, and
 * the two swap back when the section drops below the window. The word
 * that's away is inert. With reduced motion the words don't stretch: the
 * CSS hides whichever is away.
 */
export function AboutNav({
  presets,
  layout,
}: {
  /** The header presets, one of which the page chose (`RandomChoiceScript`). */
  presets: HeaderSettings[];
  /** The words, laid out on the server (`layoutNav`). */
  layout: NavLayout;
}) {
  const index = Number(usePageChoice(PRESET_ATTRIBUTE, "0"));
  const settings = presets[index] ?? presets[0];
  const { settings: chosen, replays } = useNavStore();
  const motion = chosen ?? NAV_MOTION;
  const { enhanced } = useEnhanced("nav");
  // Only read once enhanced, which is never on the server.
  const stretch = enhanced && !reducedMotion();
  const about = useTimeline(riseSeconds(motion));
  const work = useTimeline(riseSeconds(motion));

  // Whether the about section is in the window, so "Work" shows.
  const [atAbout, setAtAbout] = React.useState(false);
  React.useEffect(() => {
    const section = document.getElementById(ABOUT_ID);
    if (!enhanced || !section) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setAtAbout(true);
      } else if (
        entry.boundingClientRect.top >=
        (entry.rootBounds?.bottom ?? window.innerHeight)
      ) {
        setAtAbout(false);
      }
    });
    observer.observe(section);
    return () => observer.disconnect();
  }, [enhanced]);

  // "About" waits above until the delay has passed, then whichever word
  // the page's place calls for plays in, and the other out. The one
  // leaving goes first, and the other starts once it has gone, and the
  // gap has passed, so the two never overlap; unless it's away already,
  // when the other comes straight in.
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    if (!stretch) return;
    const timer = window.setTimeout(
      () => setReady(true),
      ENTRANCE_DELAY * 1000,
    );
    return () => window.clearTimeout(timer);
  }, [stretch]);
  const leaving = atAbout ? about : work;
  const arriving = atAbout ? work : about;
  const wait = riseSeconds(motion) + motion.gap;
  React.useEffect(() => {
    if (!ready) return;
    const gone = leaving.current() <= 0;
    leaving.play(0);
    if (gone) {
      arriving.play(1);
      return;
    }
    const timer = window.setTimeout(() => arriving.play(1), wait * 1000);
    return () => window.clearTimeout(timer);
    // `leaving` and `arriving` are the two timelines, swapped by `atAbout`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, atAbout, wait]);
  // The panel's Replay plays the shown word in again.
  const replayAbout = about.replay;
  const replayWork = work.replay;
  React.useEffect(() => {
    if (!replays) return;
    (atAbout ? replayWork : replayAbout)();
    // Only on a replay, not as the page's place changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replays]);

  // Layout units per rem: the words' boxes, a cap height tall, are drawn
  // `--nav-height` rem tall. The margin reaches the window's edge from the
  // nav's box, which is as tall as the corner logo, with the words centred
  // in it.
  const unitsPerRem = layout.about.top / (settings.cornerHeight * HEIGHT);
  const inset = (settings.cornerHeight * (1 - HEIGHT)) / 2;
  const margin = (settings.cornerMargin + inset) * unitsPerRem;

  return (
    <nav
      className={styles.nav}
      style={{ "--nav-ratio": HEIGHT } as React.CSSProperties}
      aria-label="Site"
      data-enhanced={enhanced || undefined}
      data-at-about={atAbout || undefined}
    >
      <NavWord
        href={`#${ABOUT_ID}`}
        word="About"
        layout={layout.about}
        timeline={about}
        active={stretch}
        motion={motion}
        angle={DOWN}
        // From above the top edge: the margin and the word's height.
        distance={margin + layout.about.top + layout.about.bottom}
        away={atAbout}
      />
      <NavWord
        href={`#${PROJECTS_ID}`}
        word="Work"
        layout={layout.work}
        timeline={work}
        active={stretch}
        motion={motion}
        angle={LEFT}
        // From past the right edge: the margin and the word's width.
        distance={margin + layout.work.width}
        away={!atAbout}
        className={styles.navWork}
      />
    </nav>
  );
}

/** One of the nav's words, as a link drawn as letter paths. */
function NavWord({
  href,
  word,
  layout,
  timeline,
  active,
  motion,
  angle,
  distance,
  away,
  className,
}: {
  href: string;
  word: string;
  layout: TitleLayout;
  timeline: ReturnType<typeof useTimeline>;
  active: boolean;
  motion: NavSettings;
  angle: number;
  distance: number;
  /**
   * Off screen, or on its way, or hidden with reduced motion: not for the
   * keyboard or assistive tech. Only ever true once enhanced.
   */
  away: boolean;
  className?: string;
}) {
  const glyphs = React.useMemo(() => parseGlyphs(layout.glyphs), [layout]);
  const ref = React.useRef<SVGSVGElement>(null);
  const { width, top, bottom } = layout;
  // Rendered at rest; the stretch draws into the paths itself.
  useStretchedLine({
    svg: ref,
    glyphs,
    distance,
    active,
    settings: motion,
    timeline,
    angle,
    waitScale: motion.scale,
  });
  return (
    <a
      className={className ? `${styles.navLink} ${className}` : styles.navLink}
      href={href}
      inert={away}
      data-away={away || undefined}
    >
      <span className={styles.visuallyHidden}>{word}</span>
      <svg
        ref={ref}
        className={styles.navWord}
        viewBox={`0 ${-top} ${width} ${top + bottom}`}
        style={{ fontSize: `${EM}px` }}
        aria-hidden="true"
      >
        {glyphs.map((glyph, i) => (
          <path key={i} d={layout.glyphs[i].d} />
        ))}
      </svg>
    </a>
  );
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
