"use client";

import React from "react";

import { shapePoints, toPathData } from "@/app/experiments/(prototypes)/stretch/stretch";
import { visibleProjects } from "@/app/projects";
import { BackgroundGradient } from "@/components/background-gradient";
import { logos, placeLogo, type PlacedGlyph } from "@/logos";

import { FullWindowDrawing } from "../../FullWindowDrawing";
import { Panel } from "../../Panel";
import panelStyles from "../../panel.module.scss";
import { PresetControls } from "../../PresetControls";
import { Range } from "../../Range";

import { cornerTransform } from "./corner";
import {
  PhaseControls,
  phaseSeconds,
  phaseStagger,
  type PhaseSettings,
} from "./PhaseControls";
import { offset, stretchWord } from "./stretchWord";
import { DEFAULT_TAGLINE, Tagline, TaglineControls } from "./Tagline";
import type { IntroSettings } from "./settings";
import { useTimeline } from "./useTimeline";
import type { WordMotion } from "./WordMotion";

import styles from "./intro.module.scss";

/** Space around the logo in the viewBox, as a fraction of its larger side. */
const PADDING = 0.5;

/** Where the background gradient's hues start without an offset. */
const DEFAULT_START_HUE = 90;

const WHOLE_WORD: WordMotion = {
  split: "word",
  stagger: 0,
  staggerEasing: "linear",
  reverse: false,
};

// "Soul" stretches in as one word; "Fresh" letter by letter.
const DEFAULT_ENTRANCE: PhaseSettings = {
  seconds: 2,
  pointDuration: 0.3,
  easing: "easeInOutCubic",
  progressEasing: "linear",
  soul: WHOLE_WORD,
  fresh: {
    split: "letters",
    stagger: 0.5,
    staggerEasing: "easeOutCubic",
    reverse: false,
  },
  freshDelay: 0,
};

const DEFAULT_CORNER: PhaseSettings = {
  ...DEFAULT_ENTRANCE,
  seconds: 0.6,
  fresh: WHOLE_WORD,
};

const DEFAULT_SETTINGS: Omit<IntroSettings, "logo"> = {
  entrance: DEFAULT_ENTRANCE,
  corner: DEFAULT_CORNER,
  trigger: 200,
  cornerHeight: 48,
  cornerMargin: 24,
  tagline: DEFAULT_TAGLINE,
  startHue: DEFAULT_START_HUE,
  difference: false,
};

/**
 * Prototype of the intro: one saved logo drawn from its glyph shapes,
 * filling the window. "Soul" stretches in from off the left of the window
 * and "Fresh" from off the bottom. Scrolling past a trigger stretches the
 * logo into the top-left corner at a smaller size, and scrolling back
 * stretches it out again. Click it to cycle through the saved logos, which
 * scrolls back to the top and replays the entrance. The tagline sits under
 * the logo in the page, and scrolls away.
 */
export function IntroPrototype() {
  const [index, setIndex] = React.useState(0);
  const [entranceSettings, setEntranceSettings] = React.useState(
    DEFAULT_SETTINGS.entrance,
  );
  const [cornerSettings, setCornerSettings] = React.useState(
    DEFAULT_SETTINGS.corner,
  );
  // How far down the page the corner move starts, and where it ends up, in
  // CSS px.
  const [trigger, setTrigger] = React.useState(DEFAULT_SETTINGS.trigger);
  const [cornerHeight, setCornerHeight] = React.useState(
    DEFAULT_SETTINGS.cornerHeight,
  );
  const [cornerMargin, setCornerMargin] = React.useState(
    DEFAULT_SETTINGS.cornerMargin,
  );
  const [taglineSettings, setTaglineSettings] = React.useState(
    DEFAULT_SETTINGS.tagline,
  );
  // How many times the background has been switched. The drawing shuffles
  // its own order, so this counts through that.
  const [drawing, setDrawing] = React.useState(0);
  // The background gradient's first hue; the drawings turn with it.
  const [startHue, setStartHue] = React.useState(DEFAULT_SETTINGS.startHue);
  const hueOffset = startHue - DEFAULT_START_HUE;
  // Draw the logo white with a difference blend, inverting what's behind it.
  const [difference, setDifference] = React.useState(
    DEFAULT_SETTINGS.difference,
  );
  const entrance = useTimeline(phaseSeconds(entranceSettings), true);
  const corner = useTimeline(phaseSeconds(cornerSettings));
  const windowSize = useWindowSize();

  // Which side of the trigger the page is scrolled to. Only crossing it
  // plays the corner move, so scrolling further either way doesn't restart it.
  const pastTrigger = React.useRef(false);
  const { play: playCorner } = corner;
  React.useEffect(() => {
    const update = () => {
      const past = window.scrollY > trigger;
      if (past === pastTrigger.current) return;
      pastTrigger.current = past;
      playCorner(past ? 1 : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [trigger, playCorner]);

  const logo = logos.logos[index];
  // logos.json is built from saved.json, which can be emptied.
  if (!logo) {
    return (
      <p>
        No saved logos. Save a combination in the logo experiment, then run{" "}
        <code>yarn cli fonts</code>.
      </p>
    );
  }
  const placed = placeLogo(logo);

  // Back to the top with the logo in the middle, then enter again.
  const restart = (logoIndex: number) => {
    window.scrollTo({ top: 0, behavior: "instant" });
    pastTrigger.current = false;
    corner.scrub(0);
    setIndex(logoIndex);
    entrance.replay();
  };
  const next = () => restart((index + 1) % logos.logos.length);

  const settings: IntroSettings = {
    logo: logo.id,
    entrance: entranceSettings,
    corner: cornerSettings,
    trigger,
    cornerHeight,
    cornerMargin,
    tagline: taglineSettings,
    startHue,
    difference,
  };
  // Presets saved before a setting existed lack it, so fall back to the
  // defaults. A preset whose logo is no longer saved keeps the current one.
  const loadPreset = (preset: IntroSettings) => {
    const loaded = { ...DEFAULT_SETTINGS, ...preset };
    setEntranceSettings({ ...DEFAULT_SETTINGS.entrance, ...loaded.entrance });
    setCornerSettings({ ...DEFAULT_SETTINGS.corner, ...loaded.corner });
    setTrigger(loaded.trigger);
    setCornerHeight(loaded.cornerHeight);
    setCornerMargin(loaded.cornerMargin);
    setTaglineSettings({ ...DEFAULT_SETTINGS.tagline, ...loaded.tagline });
    setStartHue(loaded.startHue);
    setDifference(loaded.difference);
    const logoIndex = logos.logos.findIndex((l) => l.id === loaded.logo);
    restart(logoIndex === -1 ? index : logoIndex);
  };

  // The viewBox follows the logo's own bounds, so every logo fills the same
  // stage however large its saved pixel size was.
  const { x1, y1, x2, y2 } = placed.bounds;
  const pad = Math.max(x2 - x1, y2 - y1) * PADDING;
  const box = {
    x: x1 - pad,
    y: y1 - pad,
    width: x2 - x1 + pad * 2,
    height: y2 - y1 + pad * 2,
  };
  const viewBox = [box.x, box.y, box.width, box.height]
    .map((n) => n.toFixed(2))
    .join(" ");

  // The background and tagline need no window size, so they render before
  // mount.
  const page = (
    <>
      <BackgroundGradient
        count={visibleProjects.length}
        hueOffset={hueOffset}
      />
      <FullWindowDrawing index={drawing} hueOffset={hueOffset} />
      <Tagline settings={taglineSettings} />
    </>
  );
  // Where the window's edges are depends on its size.
  if (!windowSize) return page;

  // The window's edges in viewBox units. With "meet" the viewBox is scaled to
  // fit and centered, so the window shows more of one axis than it covers.
  const fit = Math.min(
    windowSize.width / box.width,
    windowSize.height / box.height,
  );
  const windowLeft = box.x + box.width / 2 - windowSize.width / fit / 2;
  const windowBottom = box.y + box.height / 2 + windowSize.height / fit / 2;

  // Each word starts just past its window edge, then stretches home.
  const soulPoints = placed.soul.flatMap((glyph) => shapePoints(glyph.shape));
  const soulDistance = Math.max(...soulPoints.map(([x]) => x)) - windowLeft;
  const freshPoints = placed.fresh.flatMap((glyph) => shapePoints(glyph.shape));
  const freshDistance =
    windowBottom - Math.min(...freshPoints.map(([, y]) => y));

  // The entrance: each word from offscreen to home. "Fresh" starts
  // `freshDelay` after "Soul".
  const entranceElapsed = entrance.progress * phaseSeconds(entranceSettings);
  const entranceStagger = phaseStagger(entranceSettings);
  const soulIn = stretchWord(
    offset(placed.soul, 0, soulDistance),
    placed.soul,
    entranceSettings.soul,
    entranceElapsed,
    entranceSettings.seconds,
    { ...entranceStagger, angle: 0, distance: soulDistance },
  );
  const freshIn = stretchWord(
    offset(placed.fresh, 270, freshDistance),
    placed.fresh,
    entranceSettings.fresh,
    entranceElapsed - entranceSettings.freshDelay,
    entranceSettings.seconds,
    { ...entranceStagger, angle: 270, distance: freshDistance },
  );

  // The corner move, from wherever the entrance has each point.
  const toCorner = {
    ...phaseStagger(cornerSettings),
    ...cornerTransform({
      bounds: placed.bounds,
      box,
      window: windowSize,
      height: cornerHeight,
      margin: cornerMargin,
    }),
  };
  const cornerElapsed = corner.progress * phaseSeconds(cornerSettings);
  const soul = stretchWord(
    soulIn,
    placed.soul,
    cornerSettings.soul,
    cornerElapsed,
    cornerSettings.seconds,
    toCorner,
  );
  const fresh = stretchWord(
    freshIn,
    placed.fresh,
    cornerSettings.fresh,
    cornerElapsed - cornerSettings.freshDelay,
    cornerSettings.seconds,
    toCorner,
  );

  return (
    <>
      {page}
      <svg
        className={styles.logo}
        // The SVG is fixed, so it's a stacking context of its own and blends
        // with the whole page behind it.
        style={difference ? { mixBlendMode: "difference" } : undefined}
        data-inverted={difference || undefined}
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid meet"
        role="button"
        tabIndex={0}
        aria-label={`${logo.words.soul.fontKey} + ${logo.words.fresh.fontKey}: show next logo`}
        onClick={next}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            next();
          }
        }}
      >
        <Word name="soul" glyphs={soul} />
        <Word name="fresh" glyphs={fresh} />
      </svg>

      <Panel>
        <PresetControls
          endpoint="/experiments/intro/presets"
          settings={settings}
          onLoad={loadPreset}
        />
        <PhaseControls
          title="Entrance"
          defaultOpen
          settings={entranceSettings}
          onChange={setEntranceSettings}
          progress={entrance.progress}
          onScrub={entrance.scrub}
        />
        <PhaseControls
          title="Corner"
          settings={cornerSettings}
          onChange={setCornerSettings}
          progress={corner.progress}
          onScrub={corner.scrub}
        >
          <Range
            label="Scroll trigger"
            unit="px"
            value={trigger}
            min={0}
            max={1000}
            step={10}
            onChange={setTrigger}
          />
          <Range
            label="Corner height"
            unit="px"
            value={cornerHeight}
            min={16}
            max={200}
            step={1}
            onChange={setCornerHeight}
          />
          <Range
            label="Corner margin"
            unit="px"
            value={cornerMargin}
            min={0}
            max={100}
            step={1}
            onChange={setCornerMargin}
          />
        </PhaseControls>
        <TaglineControls
          settings={taglineSettings}
          onChange={setTaglineSettings}
        />
        <button type="button" onClick={entrance.replay}>
          Replay
        </button>
        <label className={panelStyles.checkbox}>
          <input
            type="checkbox"
            checked={difference}
            onChange={(e) => setDifference(e.target.checked)}
          />
          Logo difference blend
        </label>
        <label className={panelStyles.checkbox}>
          <input
            type="checkbox"
            checked={taglineSettings.difference}
            onChange={(e) =>
              setTaglineSettings({
                ...taglineSettings,
                difference: e.target.checked,
              })
            }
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

/** The window's size, or null until mounted. */
function useWindowSize() {
  const [size, setSize] = React.useState<{
    width: number;
    height: number;
  } | null>(null);
  React.useEffect(() => {
    const update = () =>
      setSize({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return size;
}

/** One word as a group of letter paths, so each can be animated alone. */
function Word({ name, glyphs }: { name: string; glyphs: PlacedGlyph[] }) {
  return (
    <g data-word={name}>
      {glyphs.map((glyph, i) => (
        <path key={i} data-char={glyph.char} d={toPathData(glyph.shape)} />
      ))}
    </g>
  );
}
