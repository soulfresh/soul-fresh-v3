"use client";

import React from "react";

import { ProjectSettingsProvider } from "../(prototypes)/project/ProjectSettings";
import { PRESETS } from "../(prototypes)/projects/presets";

/** The query parameter naming the projects preset to show, in development. */
const PROJECTS_PARAM = "projects";

// The URL's query only changes with a reload, so there's nothing to watch.
const noSubscribe = () => () => {};

/**
 * The projects preset the page shows: the one `?projects=` names, in
 * development, or the first. The server renders the first.
 */
export function useProjectsPreset() {
  const name = React.useSyncExternalStore(
    noSubscribe,
    () =>
      process.env.NODE_ENV === "development"
        ? new URLSearchParams(window.location.search).get(PROJECTS_PARAM)
        : null,
    () => null,
  );
  return PRESETS.find((p) => p.name === name) ?? PRESETS[0];
}

/** Reload with the projects preset named `name`. */
export function showProjectsPreset(name: string) {
  const url = new URL(window.location.href);
  url.searchParams.set(PROJECTS_PARAM, name);
  window.location.assign(url);
}

/**
 * The settings the projects in `children` move with: a projects preset,
 * chosen in the homepage's settings panel in development (see
 * `useProjectsPreset`), or the first.
 */
export function HomepageProjects({ children }: { children: React.ReactNode }) {
  return (
    <ProjectSettingsProvider snapshot={useProjectsPreset()}>
      {children}
    </ProjectSettingsProvider>
  );
}
