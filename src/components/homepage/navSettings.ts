"use client";

import React from "react";

import type { RiseSettings } from "@/components/header/taglineMotion";

/**
 * How the corner navigation's words stretch in and out: a rise, as the
 * project titles', how small the letters start, as a multiple of their
 * resting size, and how long after one word has left the other starts,
 * in seconds.
 */
export interface NavSettings extends RiseSettings {
  scale: number;
  gap: number;
}

/**
 * How the navigation moves: the project titles' rise, quicker, with the
 * letters closer together.
 */
export const NAV_MOTION: NavSettings = {
  seconds: 0.35,
  pointDuration: 0.77,
  easing: "easeOutExpo",
  progressEasing: "linear",
  motion: {
    split: "letters",
    stagger: 0.1,
    staggerEasing: "easeOutSine",
    reverse: false,
  },
  scale: 1,
  gap: 0,
};

/**
 * The settings the homepage's panel has chosen for the navigation, in
 * development, and a count of its replays. `AboutNav` reads them; the
 * panel writes them. Unset, the nav moves with `NAV_MOTION`.
 */
interface NavStore {
  settings: NavSettings | null;
  replays: number;
}

let store: NavStore = { settings: null, replays: 0 };
const listeners = new Set<() => void>();

function emit(next: NavStore) {
  store = next;
  for (const listener of listeners) listener();
}

export function setNavSettings(settings: NavSettings) {
  emit({ ...store, settings });
}

/** Play the shown word's move in again. */
export function replayNav() {
  emit({ ...store, replays: store.replays + 1 });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getSnapshot = () => store;
// Nothing is chosen on the server.
const serverStore: NavStore = { settings: null, replays: 0 };
const getServerSnapshot = () => serverStore;

export function useNavStore(): NavStore {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
