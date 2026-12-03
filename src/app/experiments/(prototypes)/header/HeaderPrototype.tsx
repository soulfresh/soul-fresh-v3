"use client";

import React from "react";

import { visibleProjects } from "@/app/projects";
import { BackgroundGradient } from "@/components/background-gradient";

import { FullWindowDrawing } from "../../FullWindowDrawing";
import { NoJsToggle, useEnhanced } from "../../NoJsToggle";
import { Panel } from "../../Panel";
import panelStyles from "../../panel.module.scss";
import { PresetControls } from "../../PresetControls";
import { Range } from "../../Range";

import { CornerHeader } from "./CornerHeader";
import { hueOffset, layoutProps, presetSettings } from "./headerLayout";
import { HeroLogo } from "./HeroLogo";
import { PhaseControls, phaseSeconds } from "./PhaseControls";
import { PRESETS } from "./presets";
import type { HeaderSettings } from "./settings";
import { Tagline, TaglineMotionControls } from "./Tagline";
import {
  DEFAULT_TAGLINE_FILTER,
  DEFAULT_TAGLINE_FONT,
  TaglineControls,
  TextTagline,
} from "./TextTagline";
import { useTimeline } from "./useTimeline";

import styles from "./header.module.scss";

/** A saved logo, as the panel offers it. */
export interface LogoOption {
  id: string;
  label: string;
}

/**
 * The page around a saved logo: the small logo in the fixed header and the
 * large one in the hero, with the tagline under it. The server renders the
 * first preset's logo and the SVG tagline at rest. Once mounted, the large
 * logo plays the preset's entrance and moves into the header logo's place
 * on scroll, the CSS swap between the two logos is turned off, and the
 * tagline's lines rise in with the preset's tagline motion. The settings
 * panel loads and saves presets, picks the logo, places the corner logo
 * and sets when it moves there, turns the background's hues, switches its
 * drawing, blends the logos and tagline with it or not, and swaps the
 * tagline for a text one to try other fonts.
 */
export function HeaderPrototype({
  restingLogo,
  cornerLogo,
  logoOptions,
}: {
  /** The large logo at rest: every saved logo (`LogoChoice`). */
  restingLogo: React.ReactNode;
  /** The header's logo: every saved logo (`LogoChoice`). */
  cornerLogo: React.ReactNode;
  /** The saved logos, for the panel to choose from. */
  logoOptions: LogoOption[];
}) {
  const [settings, setSettings] = React.useState(() =>
    presetSettings(PRESETS[0]),
  );
  const change = (changes: Partial<HeaderSettings>) =>
    setSettings((s) => ({ ...s, ...changes }));
  // Counts loads that change the settings and changes of logo, which key
  // the large logo so its entrance starts afresh. The first preset loading
  // on mount is what the server rendered, so it doesn't replay.
  const [entrances, setEntrances] = React.useState(0);
  // Here rather than in the large logo, so the panel can scrub them.
  const entrance = useTimeline(phaseSeconds(settings.entrance));
  const corner = useTimeline(phaseSeconds(settings.corner));
  const loadPreset = (preset: HeaderSettings) => {
    const loaded = presetSettings(preset);
    if (JSON.stringify(loaded) === JSON.stringify(settings)) return;
    setSettings(loaded);
    setEntrances((n) => n + 1);
  };
  // JavaScript animates the logo and tagline instead of the CSS swapping
  // the logos.
  const { enhanced, jsOff } = useEnhanced();
  const cornerRef = React.useRef<HTMLSpanElement>(null);
  const switchRef = React.useRef<HTMLDivElement>(null);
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
  const hues = hueOffset(settings);
  // How many times the background has been switched. The drawing shuffles
  // its own order, so this counts through that.
  const [drawing, setDrawing] = React.useState(0);
  // A preset whose logo is no longer saved falls back to the first logo.
  const logo =
    logoOptions.find((l) => l.id === settings.logo)?.id ?? logoOptions[0].id;

  return (
    // Shows the chosen logo in both places (see LogoChoice).
    <div data-logo={logo}>
      <CornerHeader
        settings={settings}
        href="/experiments/header"
        enhanced={enhanced}
        inert={enhanced && !inCorner}
        logoRef={cornerRef}
      >
        {cornerLogo}
      </CornerHeader>
      <main
        className={`${styles.page} ${styles.tall}`}
        {...layoutProps(settings).page}
      >
        <div ref={switchRef} className={styles.logoSwitch} aria-hidden />
        <BackgroundGradient count={visibleProjects.length} hueOffset={hues} />
        {/* Decorative and random, so it renders nothing until mounted. */}
        <FullWindowDrawing index={drawing} hueOffset={hues} />
        <section className={styles.hero}>
          <HeroLogo
            key={entrances}
            entrance={settings.entrance}
            corner={settings.corner}
            entranceTimeline={entrance}
            cornerTimeline={corner}
            enhanced={enhanced}
            cornerRef={cornerRef}
            headerLayout={settings.cornerMargin}
            switchRef={switchRef}
            onCornerChange={setInCorner}
            className={styles.heroTitle}
            svgClassName={styles.heroMotion}
          >
            {restingLogo}
          </HeroLogo>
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
          endpoint="/experiments/header/presets"
          settings={settings}
          onLoad={loadPreset}
        />
        <label className={panelStyles.field}>
          Logo
          <select
            value={logo}
            onChange={(e) => {
              change({ logo: e.target.value });
              setEntrances((n) => n + 1);
            }}
          >
            {logoOptions.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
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
        >
          <Range
            label="Max font size"
            unit="rem"
            value={settings.tagline.fontSize}
            min={1}
            max={19}
            step={0.0625}
            onChange={(fontSize) =>
              change({ tagline: { ...settings.tagline, fontSize } })
            }
          />
          <Range
            label="Line height (of size)"
            unit="times"
            value={settings.tagline.lineHeight}
            min={0.6}
            max={2}
            step={0.05}
            onChange={(lineHeight) =>
              change({ tagline: { ...settings.tagline, lineHeight } })
            }
          />
          <Range
            label="Peek"
            unit="em"
            value={settings.tagline.peek}
            min={-1}
            max={2}
            step={0.025}
            onChange={(peek) =>
              change({ tagline: { ...settings.tagline, peek } })
            }
          />
          <TaglineMotionControls
            settings={settings.tagline}
            onChange={(tagline) => change({ tagline })}
          />
        </TaglineControls>
        <PhaseControls
          title="Entrance"
          settings={settings.entrance}
          onChange={(entrance) => change({ entrance })}
          progress={entrance.progress}
          onScrub={entrance.scrub}
        />
        <PhaseControls
          title="Corner"
          settings={settings.corner}
          onChange={(corner) => change({ corner })}
          progress={corner.progress}
          onScrub={corner.scrub}
        >
          <Range
            label="Scroll trigger"
            unit="rem"
            value={settings.trigger}
            min={0}
            max={62.5}
            step={0.625}
            onChange={(trigger) => change({ trigger })}
          />
          <Range
            label="Corner height"
            unit="rem"
            value={settings.cornerHeight}
            min={1}
            max={12.5}
            step={0.0625}
            onChange={(cornerHeight) => change({ cornerHeight })}
          />
          <Range
            label="Corner margin"
            unit="rem"
            value={settings.cornerMargin}
            min={0}
            max={6.25}
            step={0.0625}
            onChange={(cornerMargin) => change({ cornerMargin })}
          />
        </PhaseControls>
        <button type="button" onClick={entrance.replay}>
          Replay
        </button>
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
    </div>
  );
}
