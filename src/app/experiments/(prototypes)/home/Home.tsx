"use client";

import React from "react";

import { visibleProjects } from "@/app/projects";
import { BackgroundGradient } from "@/components/background-gradient";
import { logos } from "@/logos";

import { FullWindowDrawing } from "../../FullWindowDrawing";
import { NoJsToggle, useEnhanced } from "../../NoJsToggle";
import { Panel } from "../../Panel";
import panelStyles from "../../panel.module.scss";
import { PresetControls } from "../../PresetControls";
import { Range } from "../../Range";
import type { IntroSettings } from "../intro/settings";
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
 * A preset's settings. Presets saved before a tagline setting existed lack
 * it, so it falls back to the default. The preset's name comes along, and
 * saving replaces it.
 */
function presetSettings(preset: IntroSettings): IntroSettings {
  return { ...preset, tagline: { ...DEFAULT_TAGLINE, ...preset.tagline } };
}

/**
 * The page around a saved logo: the small logo in the fixed header and the
 * large one in the hero, with the tagline under it. The server renders the
 * first preset's logo and the SVG tagline at rest. Once mounted, the large
 * logo plays the preset's entrance and moves into the header logo's place
 * on scroll, the CSS swap between the two logos is turned off, and the
 * tagline's lines rise in with the preset's tagline motion. The
 * settings panel loads and saves presets, picks the logo, turns the
 * background's hues, switches its drawing, blends the logos and tagline
 * with it or not, and swaps the tagline for a text one to try other fonts.
 */
export function Home() {
  const [settings, setSettings] = React.useState(() =>
    presetSettings(PRESETS[0]),
  );
  const change = (changes: Partial<IntroSettings>) =>
    setSettings((s) => ({ ...s, ...changes }));
  // Counts loads that change the settings and changes of logo, which key
  // the large logo so its entrance starts afresh. The first preset loading
  // on mount is what the server rendered, so it doesn't replay.
  const [entrances, setEntrances] = React.useState(0);
  const loadPreset = (preset: IntroSettings) => {
    const loaded = presetSettings(preset);
    if (JSON.stringify(loaded) === JSON.stringify(settings)) return;
    setSettings(loaded);
    setEntrances((n) => n + 1);
  };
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
  // The drawings turn with the background gradient's first hue.
  const hueOffset = settings.startHue - DEFAULT_START_HUE;
  // How many times the background has been switched. The drawing shuffles
  // its own order, so this counts through that.
  const [drawing, setDrawing] = React.useState(0);
  // A preset whose logo is no longer saved falls back to the first logo.
  const logo =
    logos.logos.find((l) => l.id === settings.logo) ?? logos.logos[0];

  return (
    <>
      {/* Outside <main>, so it's the page's banner landmark. */}
      <header
        className={styles.header}
        data-enhanced={enhanced || undefined}
        data-blend={settings.difference || undefined}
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
        data-logo-blend={settings.difference || undefined}
        data-tagline-blend={settings.tagline.difference || undefined}
      >
        <BackgroundGradient
          count={visibleProjects.length}
          hueOffset={hueOffset}
        />
        {/* Decorative and random, so it renders nothing until mounted. */}
        <FullWindowDrawing index={drawing} hueOffset={hueOffset} />
        <section className={styles.hero}>
          <HeroLogo
            key={entrances}
            logo={logo}
            entrance={settings.entrance}
            corner={settings.corner}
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
              settings={settings.tagline}
              enhanced={enhanced}
              className={styles.tagline}
            />
          )}
        </section>
      </main>

      <Panel>
        <NoJsToggle checked={jsOff} />
        <PresetControls
          endpoint="/experiments/home/presets"
          settings={settings}
          onLoad={loadPreset}
        />
        <label className={panelStyles.field}>
          Logo
          <select
            value={logo.id}
            onChange={(e) => {
              change({ logo: e.target.value });
              setEntrances((n) => n + 1);
            }}
          >
            {logos.logos.map((l) => (
              <option key={l.id} value={l.id}>
                {l.words.soul.fontKey} + {l.words.fresh.fontKey}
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
            checked={settings.difference}
            onChange={(e) => change({ difference: e.target.checked })}
          />
          Logo difference blend
        </label>
        <label className={panelStyles.checkbox}>
          <input
            type="checkbox"
            checked={settings.tagline.difference}
            onChange={(e) =>
              change({
                tagline: { ...settings.tagline, difference: e.target.checked },
              })
            }
          />
          Tagline difference blend
        </label>
        <Range
          label="Starting hue"
          unit="degrees"
          value={settings.startHue}
          min={0}
          max={359}
          step={1}
          onChange={(startHue) => change({ startHue })}
        />
        <button type="button" onClick={() => setDrawing((d) => d + 1)}>
          Switch background
        </button>
      </Panel>
    </>
  );
}
