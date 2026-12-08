"use client";

import React from "react";

/** Fired on the window after `setUrlParam` rewrites the URL. */
const CHANGE_EVENT = "urlparam";

const subscribe = (listener: () => void) => {
  window.addEventListener("popstate", listener);
  window.addEventListener(CHANGE_EVENT, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(CHANGE_EVENT, listener);
  };
};

/**
 * The URL's query parameter `name`, or null without one: null on the
 * server and while hydrating. For settings panels that keep a choice in
 * the URL so a reload keeps it; `setUrlParam` changes it.
 */
export function useUrlParam(name: string) {
  return React.useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get(name),
    () => null,
  );
}

/**
 * Sets the URL's query parameter `name` to `value`, or removes it with
 * null, without reloading, and tells every `useUrlParam`.
 */
export function setUrlParam(name: string, value: string | null) {
  const url = new URL(window.location.href);
  if (value === null) url.searchParams.delete(name);
  else url.searchParams.set(name, value);
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
