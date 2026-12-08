"use client";

import React from "react";

import { usePresets } from "./usePresets";

import styles from "@/components/panel/panel.module.scss";

interface Props<T extends object> {
  /** The dev-only route that stores the presets, e.g. "/experiments/header/presets". */
  endpoint: string;
  settings: T;
  onLoad: (settings: T) => void;
  /** Names the select, for panels with more than one kind of preset. */
  label?: string;
  /**
   * A query parameter to keep the chosen preset's name in, without
   * reloading, so a reload loads it again rather than the first.
   */
  param?: string;
}

/**
 * Pick a saved preset to load it, or save the current settings under a name
 * you're prompted for. Saving under an existing name replaces that preset.
 * The first preset loads on mount, or with `param`, the one the URL names.
 */
export function PresetControls<T extends object>({
  endpoint,
  settings,
  onLoad,
  label = "Preset",
  param,
}: Props<T>) {
  type Preset = T & { name: string };
  // The preset last loaded or saved, offered as the name for the next save.
  const [selected, setSelected] = React.useState("");
  const select = (name: string) => {
    setSelected(name);
    if (!param) return;
    const url = new URL(window.location.href);
    url.searchParams.set(param, name);
    window.history.replaceState(window.history.state, "", url);
  };
  // Start from the URL's preset, or the first, if there is one.
  const { presets, loaded, error, save, retry } = usePresets<Preset>(
    endpoint,
    (stored) => {
      const named = param
        ? new URLSearchParams(window.location.search).get(param)
        : null;
      const first = stored.find((p) => p.name === named) ?? stored[0];
      if (!first) return;
      select(first.name);
      onLoad(first);
    },
  );

  const load = (name: string) => {
    const preset = presets.find((p) => p.name === name);
    if (!preset) return;
    select(name);
    onLoad(preset);
  };

  const saveAs = () => {
    const name = window.prompt("Name this preset", selected)?.trim();
    if (!name) return;
    if (
      name !== selected &&
      presets.some((p) => p.name === name) &&
      !window.confirm(`Replace the preset "${name}"?`)
    ) {
      return;
    }
    save({ ...settings, name });
    select(name);
  };

  return (
    <>
      <label className={styles.field}>
        {label}
        <select
          value={selected}
          disabled={!loaded || presets.length === 0}
          onChange={(e) => load(e.target.value)}
        >
          <option value="" disabled>
            {presets.length === 0 ? "No presets saved" : "Choose a preset…"}
          </option>
          {presets.map((p) => (
            <option key={p.name} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <button type="button" disabled={!loaded} onClick={saveAs}>
        Save snapshot
      </button>
      {error && (
        <p className={styles.error} role="alert">
          {error}{" "}
          <button type="button" onClick={retry}>
            Retry
          </button>
        </p>
      )}
    </>
  );
}
