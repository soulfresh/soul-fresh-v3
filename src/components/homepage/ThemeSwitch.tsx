"use client";

import React from "react";

import { useEnhanced } from "@/components/panel/NoJsToggle";

import {
  BRIGHTNESS_ATTRIBUTE,
  BRIGHTNESS_STORAGE_KEY,
  DEFAULT_THEME,
  THEMES,
  type Theme,
} from "./choices";

import styles from "./theme-switch.module.scss";

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const isTheme = (value: string | null | undefined): value is Theme =>
  THEMES.includes(value as Theme);

const page = () =>
  document.querySelector<HTMLElement>(`[${BRIGHTNESS_ATTRIBUTE}]`);

/** The page's theme, from its attribute (see `choices.ts`). */
function readTheme(): Theme {
  const value = page()?.getAttribute(BRIGHTNESS_ATTRIBUTE);
  return isTheme(value) ? value : DEFAULT_THEME;
}

/** Colour the page with `theme`, and remember it for the next visit. */
function setTheme(theme: Theme) {
  page()?.setAttribute(BRIGHTNESS_ATTRIBUTE, theme);
  try {
    localStorage.setItem(BRIGHTNESS_STORAGE_KEY, theme);
  } catch {
    // Storage may be unavailable; the page is still recoloured.
  }
  for (const listener of listeners) listener();
}

/**
 * The theme the page shows: `DEFAULT_THEME` on the server and while
 * hydrating, then the page's attribute, which the `StoredChoiceScript` may
 * have set before paint, and the switch sets.
 */
export function useTheme() {
  return React.useSyncExternalStore(subscribe, readTheme, () => DEFAULT_THEME);
}

/** The moons: a sliver for dark, a half for the default, a full one for light. */
const ICONS: Record<Theme, React.ReactNode> = {
  Dark: (
    <svg viewBox="0 0 24 24">
      <path d="M12 3a9 9 0 0 1 0 18a5 9 0 0 0 0-18z" />
    </svg>
  ),
  Default: (
    <svg viewBox="0 0 24 24">
      <path d="M12 3a9 9 0 0 1 0 18z" />
    </svg>
  ),
  Light: (
    <svg viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" />
    </svg>
  ),
};

/**
 * A three-way switch between the themes, fixed in the window's bottom-left
 * corner: a radio group styled as a track holding the three moons, with a
 * highlight that slides behind the chosen one. Rendered on the server
 * with the default theme, but hidden until enhanced, as it needs
 * JavaScript to recolour the page, and under forced colours, which
 * replace the theme (see the stylesheet).
 */
export function ThemeSwitch() {
  const theme = useTheme();
  const { enhanced } = useEnhanced();
  return (
    <fieldset
      className={styles.switch}
      aria-label="Theme"
      data-enhanced={enhanced || undefined}
    >
      <div className={styles.track} data-theme={theme}>
        <span className={styles.knob} aria-hidden="true" />
        {THEMES.map((name) => (
          <label
            key={name}
            className={
              name === theme ? `${styles.option} ${styles.active}` : styles.option
            }
          >
            <input
              type="radio"
              name="theme"
              value={name}
              checked={name === theme}
              onChange={() => setTheme(name)}
            />
            {ICONS[name]}
            <span className={styles.label}>{name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
