"use client";

import React from "react";

import { useEnhanced } from "@/components/panel/NoJsToggle";

import { CornerHeader } from "./CornerHeader";
import { layoutStyle } from "./headerLayout";
import { HeroLogo } from "./HeroLogo";
import type { TaglineLayout } from "./pathGlyphs";
import { phaseSeconds } from "./PhaseControls";
import type { HeaderSettings } from "./settings";
import { Tagline } from "./Tagline";
import { useTimeline, type Timeline } from "./useTimeline";

import styles from "./header.module.scss";

/** The large logo's two moves. */
export interface HeaderTimelines {
  entrance: Timeline;
  corner: Timeline;
}

/**
 * Timelines for `settings`' entrance and corner moves. With `frameState`,
 * their progress is React state on every frame, for a panel that shows it
 * (see `useTimeline`); the logo draws its frames outside React either way.
 */
export function useHeaderTimelines(
  settings: HeaderSettings,
  frameState = false,
): HeaderTimelines {
  return {
    entrance: useTimeline(phaseSeconds(settings.entrance), false, frameState),
    corner: useTimeline(phaseSeconds(settings.corner), false, frameState),
  };
}

/**
 * The homepage's header and the <main> it starts: the small logo in the
 * fixed header, and the large one in the hero with the tagline under it,
 * laid out by `settings`. The server renders them at rest, the CSS
 * swapping the two logos at the logo switch. Once mounted, the large logo
 * plays the entrance and moves into the header logo's place on scroll,
 * instead of the CSS swap, and the tagline's lines rise in. Both logos
 * show the logo an ancestor's `data-logo` names (see `LogoChoice`).
 *
 * `children` follow the hero in the <main>. With `timelines`, the large
 * logo's moves run on those, so a settings panel can scrub them. Change
 * `entranceKey` to play the entrance afresh, reading the logo again.
 * Without `inlineLayout`, the page's own stylesheet sets the settings'
 * custom properties (`layoutRules`), on an element around the header.
 */
export function Header({
  settings,
  href,
  restingLogo,
  cornerLogo,
  taglineLayout,
  background,
  tagline,
  timelines,
  entranceKey,
  inlineLayout = true,
  className,
  children,
}: {
  settings: HeaderSettings;
  /** The home link, pointing at the page it's on. */
  href: string;
  /** The large logo at rest: every saved logo (`LogoChoice`). */
  restingLogo: React.ReactNode;
  /** The header's logo: every saved logo (`LogoChoice`). */
  cornerLogo: React.ReactNode;
  /** The tagline's lines, laid out on the server (`layoutTagline`). */
  taglineLayout: TaglineLayout;
  /** Behind the page: the gradient and drawings. */
  background?: React.ReactNode;
  /** In place of the SVG tagline. */
  tagline?: React.ReactNode;
  timelines?: HeaderTimelines;
  entranceKey?: React.Key;
  /** Set the settings' layout as custom properties on the header and page. */
  inlineLayout?: boolean;
  /** For the <main>. */
  className?: string;
  children?: React.ReactNode;
}) {
  const own = useHeaderTimelines(settings);
  const { entrance, corner } = timelines ?? own;
  // JavaScript animates the logo and tagline instead of the CSS swapping
  // the logos.
  const { enhanced } = useEnhanced("header");
  const cornerRef = React.useRef<HTMLSpanElement>(null);
  const switchRef = React.useRef<HTMLDivElement>(null);
  // Whether the large logo has finished moving into the header logo's
  // place. Then the header shows its own logo in its stead, and the large
  // one stops drawing (see `HeroLogo`). Until it has, the header's link
  // can't be focused or clicked, as the CSS hides it without JavaScript, so
  // its focus ring never shows around an empty corner. From the timeline
  // itself, so both swap in the same frame.
  const inCorner = enhanced && corner.progress === 1;

  return (
    <>
      <CornerHeader
        settings={settings}
        href={href}
        enhanced={enhanced}
        inlineLayout={inlineLayout}
        inert={enhanced && !inCorner}
        inCorner={inCorner}
        logoRef={cornerRef}
      >
        {cornerLogo}
      </CornerHeader>
      <main
        className={className ? `${styles.page} ${className}` : styles.page}
        style={inlineLayout ? layoutStyle(settings) : undefined}
      >
        <div ref={switchRef} className={styles.logoSwitch} aria-hidden />
        {background}
        <section className={styles.hero}>
          <HeroLogo
            key={entranceKey}
            entrance={settings.entrance}
            corner={settings.corner}
            entranceTimeline={entrance}
            cornerTimeline={corner}
            enhanced={enhanced}
            cornerRef={cornerRef}
            headerLayout={settings.cornerMargin}
            switchRef={switchRef}
            className={styles.heroTitle}
            svgClassName={styles.heroMotion}
          >
            {restingLogo}
          </HeroLogo>
          {tagline ?? (
            <Tagline
              layout={taglineLayout}
              settings={settings.tagline}
              enhanced={enhanced}
              className={styles.tagline}
            />
          )}
        </section>
        {children}
      </main>
    </>
  );
}
