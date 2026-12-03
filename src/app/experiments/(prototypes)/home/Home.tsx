"use client";

import React from "react";

import { visibleProjects } from "@/app/projects";
import { BackgroundGradient } from "@/components/background-gradient";
import { logos } from "@/logos";

import { FullWindowDrawing } from "../../FullWindowDrawing";
import { NoJsToggle, useEnhanced } from "../../NoJsToggle";
import { Panel } from "../../Panel";
import panelStyles from "../../panel.module.scss";
import { Range } from "../../Range";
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

/** Where the background gradient's hues start without an offset. */
const DEFAULT_START_HUE = 90;

/**
 * The page around a saved logo: the small logo in the fixed header and the
 * large one in the hero, with the tagline under it. The server renders the
 * first preset's logo and the SVG tagline at rest. Once mounted, the large
 * logo plays the preset's entrance and moves into the header logo's place
 * on scroll, the CSS swap between the two logos is turned off, and the
 * tagline's lines rise in with the preset's tagline motion. The
 * settings panel picks the preset, turns the background's hues, switches
 * its drawing, blends the logos and tagline with it or not, and swaps the tagline for a text one to try other fonts.
 */
export function Home() {
  const [preset, setPreset] = React.useState(PRESETS[0]);
  // JavaScript animates the logo and tagline instead of the CSS swapping
  // the logos.
  const { enhanced, jsOff } = useEnhanced();
  const cornerRef = React.useRef<SVGSVGElement>(null);
  // Whether the large logo has finished moving into the header logo's
  // place. Until it has, the header's link can't be focused or clicked, as
  // the CSS hides it without JavaScript, so its focus ring never shows
  // around an empty corner.
  const [inCorner, setInCorner] = React.useState(false);
  // Text in any Google font instead of the SVG tagline.
  const [fontTester, setFontTester] = React.useState(false);
  const [taglineFont, setTaglineFont] = React.useState(DEFAULT_TAGLINE_FONT);
  const [taglineFilter, setTaglineFilter] = React.useState(
    DEFAULT_TAGLINE_FILTER,
  );
  // The background gradient's first hue; the drawings turn with it. Each
  // preset has its own, which choosing the preset restores.
  const [startHue, setStartHue] = React.useState(
    PRESETS[0].startHue,
  );
  const hueOffset = startHue - DEFAULT_START_HUE;
  // Draw the logos, and the tagline, white with a blend that inverts what's
  // behind them. Each preset has its own, which choosing it restores.
  const [logoBlend, setLogoBlend] = React.useState(PRESETS[0].difference);
  const [taglineBlend, setTaglineBlend] = React.useState(
    PRESETS[0].tagline.difference,
  );
  // How many times the background has been switched. The drawing shuffles
  // its own order, so this counts through that.
  const [drawing, setDrawing] = React.useState(0);
  // A preset whose logo is no longer saved falls back to the first logo.
  const logo =
    logos.logos.find((l) => l.id === preset.logo) ?? logos.logos[0];

  return (
    <>
      {/* Outside <main>, so it's the page's banner landmark. */}
      <header
        className={styles.header}
        data-enhanced={enhanced || undefined}
        data-blend={logoBlend || undefined}
        inert={enhanced && !inCorner}
      >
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
      <main
        className={styles.home}
        data-logo-blend={logoBlend || undefined}
        data-tagline-blend={taglineBlend || undefined}
      >
        <BackgroundGradient
          count={visibleProjects.length}
          hueOffset={hueOffset}
        />
        {/* Decorative and random, so it renders nothing until mounted. */}
        <FullWindowDrawing index={drawing} hueOffset={hueOffset} />
        <section className={styles.hero}>
          {/* Keyed by preset, so choosing one starts its entrance afresh. */}
          <HeroLogo
            key={preset.name}
            logo={logo}
            entrance={preset.entrance}
            corner={preset.corner}
            enhanced={enhanced}
            cornerRef={cornerRef}
            onCornerChange={setInCorner}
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
        <NoJsToggle checked={jsOff} />
        <label className={panelStyles.field}>
          Preset
          <select
            value={preset.name}
            onChange={(e) => {
              const chosen =
                PRESETS.find((p) => p.name === e.target.value) ?? PRESETS[0];
              setPreset(chosen);
              setStartHue(chosen.startHue);
              setLogoBlend(chosen.difference);
              setTaglineBlend(chosen.tagline.difference);
            }}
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
        <label className={panelStyles.checkbox}>
          <input
            type="checkbox"
            checked={logoBlend}
            onChange={(e) => setLogoBlend(e.target.checked)}
          />
          Logo difference blend
        </label>
        <label className={panelStyles.checkbox}>
          <input
            type="checkbox"
            checked={taglineBlend}
            onChange={(e) => setTaglineBlend(e.target.checked)}
          />
          Tagline difference blend
        </label>
        <Range
          label="Starting hue"
          unit="degrees"
          value={startHue}
          min={0}
          max={359}
          step={1}
          onChange={setStartHue}
        />
        <button type="button" onClick={() => setDrawing((d) => d + 1)}>
          Switch background
        </button>
      </Panel>
    </>
  );
}
