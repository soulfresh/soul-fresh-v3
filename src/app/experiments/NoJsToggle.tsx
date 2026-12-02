"use client";

import React from "react";

import styles from "./panel.module.scss";

/** The query parameter that, set to "off", shows the page without its JS. */
const JS_PARAM = "js";

// Neither hydration nor the URL's query changes without a reload, so
// there's nothing to watch.
const noSubscribe = () => () => {};

/**
 * Whether the prototype's JavaScript should enhance the page: false on the
 * server and while hydrating, and while the panel's No JS is on, so the
 * page shows as it is without JavaScript. Also returns `jsOff`, for the
 * toggle.
 */
export function useEnhanced() {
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
  return { enhanced: hydrated && !jsOff, jsOff };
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
