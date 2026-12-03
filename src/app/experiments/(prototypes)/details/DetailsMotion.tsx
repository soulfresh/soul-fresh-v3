"use client";

import React from "react";

import { NoJsToggle, useEnhanced } from "../../NoJsToggle";
import { Panel } from "../../Panel";
import panelStyles from "../../panel.module.scss";
import { PanelSection } from "../../PanelSection";
import { Range } from "../../Range";
import { PRESETS as INTRO_PRESETS } from "../home/presets";
import { DEFAULT_TAGLINE } from "../intro/taglineMotion";
import { PRESETS as REVEAL_PRESETS } from "../projects/presets";
import { VideoMotion } from "../projects/VideoMotion";
import { DEFAULT_SETTINGS } from "../reveal/settings";

import { ProjectTitle } from "./ProjectTitle";
import {
  DEFAULT_SPRING,
  ScrollSpring,
  type SpringSettings,
} from "./ScrollSpring";

/**
 * The details prototype's motion and its settings panel: the project's
 * title, rising with the tagline motion of the intro preset chosen in the
 * panel (the server renders the first preset's), the video's motion and
 * shadow from the reveal preset chosen in the panel, and the springs the
 * details in `scopeId` trail the scroll on, tuned in the panel, where its
 * CSS turns them on. The
 * panel's No JS shows the page as it is without JavaScript.
 *
 * `width` and `height` are the video's natural size, for its morph.
 */
export function DetailsMotion({
  name,
  videoId,
  scopeId,
  width,
  height,
}: {
  name: string;
  /** The video the title rises over. */
  videoId: string;
  /** The project, which holds the details. */
  scopeId: string;
  width: number;
  height: number;
}) {
  const [preset, setPreset] = React.useState(INTRO_PRESETS[0]);
  const [revealPreset, setRevealPreset] = React.useState(REVEAL_PRESETS[0]);
  // Presets saved before a setting existed lack it, so fall back to the
  // defaults, as the reveal prototype does when loading one.
  const revealSettings = React.useMemo(
    () => ({
      ...DEFAULT_SETTINGS,
      ...revealPreset,
      morph: { ...DEFAULT_SETTINGS.morph, ...revealPreset?.morph },
    }),
    [revealPreset],
  );
  const [spring, setSpring] = React.useState(DEFAULT_SPRING);
  const { enhanced, jsOff } = useEnhanced();
  const updateSpring = (changes: Partial<SpringSettings>) =>
    setSpring({ ...spring, ...changes });

  return (
    <>
      {/* Keyed by preset, so choosing one rises afresh. */}
      <ProjectTitle
        key={preset?.name}
        name={name}
        videoId={videoId}
        motion={{ ...DEFAULT_TAGLINE, ...preset?.tagline }}
        enhanced={enhanced}
      />
      <VideoMotion
        videoId={videoId}
        scopeId={scopeId}
        width={width}
        height={height}
        settings={revealSettings}
      />
      <ScrollSpring scopeId={scopeId} spring={spring} />
      <Panel>
        <NoJsToggle checked={jsOff} />
        <label className={panelStyles.field}>
          Intro preset
          <select
            value={preset?.name ?? ""}
            disabled={INTRO_PRESETS.length === 0}
            onChange={(e) =>
              setPreset(
                INTRO_PRESETS.find((p) => p.name === e.target.value) ??
                  INTRO_PRESETS[0],
              )
            }
          >
            {INTRO_PRESETS.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className={panelStyles.field}>
          Reveal preset
          <select
            value={revealPreset?.name ?? ""}
            disabled={REVEAL_PRESETS.length === 0}
            onChange={(e) =>
              setRevealPreset(
                REVEAL_PRESETS.find((p) => p.name === e.target.value) ??
                  REVEAL_PRESETS[0],
              )
            }
          >
            {REVEAL_PRESETS.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <PanelSection title="Detail spring" defaultOpen>
          <Range
            label="Stiffness"
            unit="count"
            value={spring.stiffness}
            min={10}
            max={2000}
            step={10}
            onChange={(stiffness) => updateSpring({ stiffness })}
          />
          <Range
            label="Damping"
            unit="times"
            value={spring.dampingRatio}
            min={0.1}
            max={4}
            step={0.05}
            onChange={(dampingRatio) => updateSpring({ dampingRatio })}
          />
        </PanelSection>
      </Panel>
    </>
  );
}
