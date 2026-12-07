"use client";

import React from "react";

import { visibleProjects } from "@/app/projects";
import {
  BRIGHTNESS_PROPERTY,
  BackgroundGradient,
  GRADIENT_BRIGHTNESS,
  GRADIENT_SATURATION,
  SATURATION_PROPERTY,
} from "@/components/background-gradient";

import { FullWindowDrawing } from "@/components/panel/FullWindowDrawing";
import { NoJsToggle, useEnhanced } from "@/components/panel/NoJsToggle";
import { Panel } from "@/components/panel/Panel";
import { PanelSection } from "@/components/panel/PanelSection";
import panelStyles from "@/components/panel/panel.module.scss";
import { PresetControls } from "../../PresetControls";
import { Range } from "@/components/panel/Range";

import { Header, useHeaderTimelines } from "@/components/header/Header";
import { hueOffset, presetSettings } from "@/components/header/headerLayout";
import type { TaglineLayout } from "@/components/header/pathGlyphs";
import { PhaseControls } from "@/components/header/PhaseControls";
import { BRIGHTNESS_PRESETS } from "@/components/header/brightness";
import { HUES } from "@/components/header/hues";
import { PRESETS } from "@/components/header/presets";
import {
  TAGLINE_BLENDS,
  type BrightnessPreset,
  type HeaderSettings,
  type TaglineBlend,
} from "@/components/header/settings";
import { TaglineMotionControls } from "@/components/header/Tagline";
import {
  DEFAULT_TAGLINE_FILTER,
  DEFAULT_TAGLINE_FONT,
  TaglineControls,
  TextTagline,
} from "./TextTagline";

import styles from "@/components/header/header.module.scss";

/** A saved logo, as the panel offers it. */
export interface LogoOption {
  id: string;
  label: string;
}

/**
 * The homepage's header (see `Header`) on a tall page, with the first
 * preset's settings, the first saved starting hue, and the logo the panel
 * chooses. The settings panel loads and saves presets of the motion and
 * layout, and of starting hues, picks the logo, places the corner logo and
 * sets when it moves there, turns the background's hues, switches its
 * drawing, blends the logos and tagline with it or not, sets the
 * background's saturation and brightness, with presets of their own, and
 * swaps the tagline for a text one to try other fonts.
 */
export function HeaderPrototype({
  restingLogo,
  cornerLogo,
  logoOptions,
  defaultLogo,
  taglineLayout,
}: {
  /** The large logo at rest: every saved logo (`LogoChoice`). */
  restingLogo: React.ReactNode;
  /** The header's logo: every saved logo (`LogoChoice`). */
  cornerLogo: React.ReactNode;
  /** The saved logos, for the panel to choose from. */
  logoOptions: LogoOption[];
  /** The logo to start with, the one shown without JavaScript. */
  defaultLogo: string;
  /** The tagline's lines, laid out on the server (`layoutTagline`). */
  taglineLayout: TaglineLayout;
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
  // Here rather than in the header, so the panel can scrub them, and show
  // their progress on every frame.
  const timelines = useHeaderTimelines(settings, true);
  const { entrance, corner } = timelines;
  const loadPreset = (preset: HeaderSettings) => {
    const loaded = presetSettings(preset);
    if (JSON.stringify(loaded) === JSON.stringify(settings)) return;
    setSettings(loaded);
    setEntrances((n) => n + 1);
  };
  const { jsOff } = useEnhanced();
  // Text in any Google font instead of the SVG tagline.
  const [fontTester, setFontTester] = React.useState(false);
  const [taglineFont, setTaglineFont] = React.useState(DEFAULT_TAGLINE_FONT);
  const [taglineFilter, setTaglineFilter] = React.useState(
    DEFAULT_TAGLINE_FILTER,
  );
  // Presets of their own: the homepage picks one at random, apart from the
  // motion's preset.
  const [startHue, setStartHue] = React.useState(HUES[0]?.startHue ?? 90);
  // The drawings turn with the background gradient's first hue.
  const hues = hueOffset(startHue);
  // Presets of their own too, for the homepage's dark mode, with a blend
  // for the tagline to try against them. Applied as the gradient's custom
  // properties on the element around it, and the tagline's blend, drawn
  // white rather than its near-black so the blend shows; the header's
  // own, inline, win over both while its difference blend is on.
  const [colouring, setColouring] = React.useState<Colouring>(() =>
    pickColouring(BRIGHTNESS_PRESETS[0]),
  );
  const colouringStyle = {
    [SATURATION_PROPERTY]: `${colouring.saturation}%`,
    [BRIGHTNESS_PROPERTY]: `${colouring.brightness}%`,
    ...(colouring.taglineBlend && {
      "--tagline-blend": colouring.taglineBlend,
      "--tagline-fill": "#fff",
    }),
  } as React.CSSProperties;
  // How many times the background has been switched. The drawing shuffles
  // its own order, so this counts through that.
  const [drawing, setDrawing] = React.useState(0);
  // Not part of the presets: the homepage picks one at random.
  const [logo, setLogo] = React.useState(defaultLogo);

  return (
    // Shows the chosen logo in both places (see LogoChoice).
    <div data-logo={logo} style={colouringStyle}>
      <Header
        settings={settings}
        href="/experiments/header"
        restingLogo={restingLogo}
        cornerLogo={cornerLogo}
        taglineLayout={taglineLayout}
        timelines={timelines}
        entranceKey={entrances}
        className={styles.tall}
        background={
          <>
            <BackgroundGradient
              count={visibleProjects.length}
              hueOffset={hues}
            />
            {/* Decorative and random, so it renders nothing until mounted. */}
            <FullWindowDrawing index={drawing} hueOffset={hues} />
          </>
        }
        // Text tries any Google font without building its outlines.
        tagline={
          fontTester ? (
            <TextTagline font={taglineFont} className={styles.tagline} />
          ) : undefined
        }
      />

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
              setLogo(e.target.value);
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
        <PanelSection title="Starting hue">
          <PresetControls
            endpoint="/experiments/header/hues"
            label="Hue preset"
            settings={{ startHue }}
            onLoad={(preset) => setStartHue(preset.startHue)}
          />
          <Range
            label="Starting hue"
            unit="degrees"
            value={startHue}
            min={0}
            max={359}
            step={1}
            onChange={setStartHue}
          />
        </PanelSection>
        <PanelSection title="Brightness" defaultOpen>
          <PresetControls
            endpoint="/experiments/header/brightness"
            label="Brightness preset"
            settings={colouring}
            onLoad={(preset) => setColouring(pickColouring(preset))}
          />
          <Range
            label="Saturation"
            unit="percent"
            value={colouring.saturation}
            min={0}
            max={100}
            step={1}
            onChange={(saturation) =>
              setColouring((c) => ({ ...c, saturation }))
            }
          />
          <Range
            label="Brightness"
            unit="percent"
            value={colouring.brightness}
            min={0}
            max={100}
            step={1}
            onChange={(brightness) =>
              setColouring((c) => ({ ...c, brightness }))
            }
          />
          <label className={panelStyles.field}>
            Tagline blend
            <select
              value={colouring.taglineBlend ?? ""}
              onChange={(e) =>
                setColouring((c) => ({
                  ...c,
                  taglineBlend: (e.target.value || undefined) as
                    | TaglineBlend
                    | undefined,
                }))
              }
            >
              <option value="">Header preset&apos;s</option>
              {TAGLINE_BLENDS.map((blend) => (
                <option key={blend} value={blend}>
                  {blend}
                </option>
              ))}
            </select>
          </label>
        </PanelSection>
        <button type="button" onClick={() => setDrawing((d) => d + 1)}>
          Switch background
        </button>
      </Panel>
    </div>
  );
}

/** A brightness preset's settings, without its name. */
type Colouring = Omit<BrightnessPreset, "name">;

/**
 * The colouring a brightness preset keeps, or the gradient's defaults
 * without one; a preset saved before the tagline's blend was kept leaves
 * it unset.
 */
function pickColouring(preset: Colouring | undefined): Colouring {
  return {
    saturation: preset?.saturation ?? GRADIENT_SATURATION,
    brightness: preset?.brightness ?? GRADIENT_BRIGHTNESS,
    ...(preset?.taglineBlend && { taglineBlend: preset.taglineBlend }),
  };
}
