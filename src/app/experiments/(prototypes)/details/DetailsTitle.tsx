"use client";

import React from "react";

import { NoJsToggle, useEnhanced } from "../../NoJsToggle";
import { Panel } from "../../Panel";
import panelStyles from "../../panel.module.scss";
import { PRESETS } from "../home/presets";
import { DEFAULT_TAGLINE } from "../intro/taglineMotion";

import { ProjectTitle } from "./ProjectTitle";

/**
 * The project's title, rising with the tagline motion of the intro preset
 * chosen in the settings panel. The server renders the first preset's.
 * The panel's No JS shows it as it is without JavaScript.
 */
export function DetailsTitle({
  name,
  videoId,
}: {
  name: string;
  /** The video the title rises over. */
  videoId: string;
}) {
  const [preset, setPreset] = React.useState(PRESETS[0]);
  const { enhanced, jsOff } = useEnhanced();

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
      <Panel>
        <NoJsToggle checked={jsOff} />
        <label className={panelStyles.field}>
          Preset
          <select
            value={preset?.name ?? ""}
            disabled={PRESETS.length === 0}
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
      </Panel>
    </>
  );
}
