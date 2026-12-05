"use client";

import React from "react";

// The script sets the choices once, before hydration, so there's nothing
// to watch.
const noSubscribe = () => () => {};

/**
 * The value `RandomChoiceScript` chose for `attribute`: `fallback`, the
 * value the server rendered, on the server and while hydrating, then the
 * attribute's value, read from the first element in the page that has it.
 */
export function usePageChoice(attribute: string, fallback: string) {
  return React.useSyncExternalStore(
    noSubscribe,
    () =>
      document.querySelector(`[${attribute}]`)?.getAttribute(attribute) ??
      fallback,
    () => fallback,
  );
}
