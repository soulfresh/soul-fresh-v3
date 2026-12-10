"use client";

import React from "react";

import styles from "./panel.module.scss";

/** The query parameter that, set to "off", shows the page without its JS. */
const JS_PARAM = "js";

/**
 * Query parameters for finding which enhancement causes a problem, each a
 * comma-separated list of `Feature`s: `on` enhances only those, `off`
 * all but those.
 */
const ON_PARAM = "on";
const OFF_PARAM = "off";

/** The enhancements `?on=` and `?off=` can choose between. */
export type Feature =
  | "header"
  | "drawing"
  | "colors"
  | "years"
  | "about"
  | "nav"
  | "cover"
  | "title"
  | "video"
  | "playback"
  | "spring"
  | "details";

// Neither hydration nor the URL's query changes without a reload, so
// there's nothing to watch.
const noSubscribe = () => () => {};

/**
 * Whether the page's JavaScript should enhance the page: false on the
 * server and while hydrating, and while the panel's No JS is on, so the
 * page shows as it is without JavaScript. With `feature`, also false where
 * `?on=` leaves it out or `?off=` names it. Also returns `jsOff`, for the
 * toggle.
 */
export function useEnhanced(feature?: Feature) {
  const hydrated = React.useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  const jsOff = React.useSyncExternalStore(
    noSubscribe,
    () => new URLSearchParams(window.location.search).get(JS_PARAM) === "off",
    () => false,
  );
  const featureOff = React.useSyncExternalStore(
    noSubscribe,
    () => feature !== undefined && isFeatureOff(feature),
    () => false,
  );
  return { enhanced: hydrated && !jsOff && !featureOff, jsOff };
}

function isFeatureOff(feature: Feature) {
  const params = new URLSearchParams(window.location.search);
  const list = (name: string) => params.get(name)?.split(",");
  const on = list(ON_PARAM);
  return (on !== undefined && !on.includes(feature)) ||
    (list(OFF_PARAM)?.includes(feature) ?? false);
}

/**
 * The panel's No JS checkbox, which reloads the page with its JavaScript
 * enhancements off or on. `checked` is `useEnhanced`'s `jsOff`.
 */
export function NoJsToggle({ checked }: { checked: boolean }) {
  return (
    <label className={styles.checkbox}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => toggleJs(e.target.checked)}
      />
      No JS
    </label>
  );
}

/** Reload with the page's JavaScript on or off. */
function toggleJs(off: boolean) {
  const url = new URL(window.location.href);
  if (off) url.searchParams.set(JS_PARAM, "off");
  else url.searchParams.delete(JS_PARAM);
  window.location.assign(url);
}
