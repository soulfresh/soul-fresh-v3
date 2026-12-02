"use client";

import React from "react";

import { visibleProjects } from "@/app/projects";
import { BackgroundGradient } from "@/components/background-gradient";
import { logos } from "@/logos";

import { Panel } from "../../Panel";
import panelStyles from "../../panel.module.scss";
import { DEFAULT_TAGLINE } from "../intro/taglineMotion";

import { HeroLogo } from "./HeroLogo";
import { LogoMark } from "./LogoMark";
import { PRESETS } from "./presets";
import { Tagline } from "./Tagline";
import {
  DEFAULT_TAGLINE_FILTER,
  DEFAULT_TAGLINE_FONT,
  TaglineControls,
  TextTagline,
} from "./TextTagline";

import styles from "./home.module.scss";

/**
 * The page around a saved logo: the small logo in the fixed header and the
 * large one in the hero, with the tagline under it. The server renders the
 * first preset's logo and the SVG tagline at rest. Once mounted, the large
 * logo plays the preset's entrance and moves into the header logo's place
 * on scroll, the CSS swap between the two logos is turned off, and the
 * tagline's lines rise in with the preset's tagline motion. The
 * settings panel picks the preset, and swaps the tagline for a text one to
 * try other fonts.
 */
export function Home() {
  const [preset, setPreset] = React.useState(PRESETS[0]);
  // Hydrated, so JavaScript animates the logo instead of the CSS swapping
  // it. False on the server and while hydrating, true after.
  const enhanced = React.useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  const cornerRef = React.useRef<SVGSVGElement>(null);
  // Text in any Google font instead of the SVG tagline.
  const [fontTester, setFontTester] = React.useState(false);
  const [taglineFont, setTaglineFont] = React.useState(DEFAULT_TAGLINE_FONT);
  const [taglineFilter, setTaglineFilter] = React.useState(
    DEFAULT_TAGLINE_FILTER,
  );
  // A preset whose logo is no longer saved falls back to the first logo.
  const logo =
    logos.logos.find((l) => l.id === preset.logo) ?? logos.logos[0];

  return (
    <>
      {/* Outside <main>, so it's the page's banner landmark. */}
      <header className={styles.header} data-enhanced={enhanced || undefined}>
        {/* The home link, here pointing at this page as "/" will on the
            homepage, so it says it's the current page. */}
        <a
          className={styles.headerLink}
          href="/experiments/home"
          aria-current="page"
          aria-label="Soul Fresh"
        >
          <LogoMark
            ref={cornerRef}
            logo={logo}
            className={styles.headerLogo}
          />
        </a>
      </header>
      <main className={styles.home}>
        <BackgroundGradient count={visibleProjects.length} />
        <section className={styles.hero}>
          {/* Keyed by preset, so choosing one starts its entrance afresh. */}
          <HeroLogo
            key={preset.name}
            logo={logo}
            entrance={preset.entrance}
            corner={preset.corner}
            enhanced={enhanced}
            cornerRef={cornerRef}
            className={styles.heroTitle}
            svgClassName={styles.heroLogo}
          />
          {/* Text tries any Google font without building its outlines. */}
          {fontTester ? (
            <TextTagline font={taglineFont} className={styles.tagline} />
          ) : (
            <Tagline
              settings={{ ...DEFAULT_TAGLINE, ...preset.tagline }}
              enhanced={enhanced}
              className={styles.tagline}
            />
          )}
        </section>
      </main>

      <Panel>
        <label className={panelStyles.field}>
          Preset
          <select
            value={preset.name}
            onChange={(e) =>
              setPreset(
                PRESETS.find((p) => p.name === e.target.value) ?? PRESETS[0],
              )
            }
          >
            {PRESETS.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <TaglineControls
          fontTester={fontTester}
          onFontTesterChange={setFontTester}
          font={taglineFont}
          filter={taglineFilter}
          onFontChange={setTaglineFont}
          onFilterChange={setTaglineFilter}
        />
      </Panel>
    </>
  );
}

// Whether the page is hydrated never changes, so there's nothing to watch.
const noSubscribe = () => () => {};
