"use client";

import React from "react";

import aboutStyles from "@/components/about/about.module.scss";
import headerStyles from "@/components/header/header.module.scss";
import { useEnhanced } from "@/components/panel/NoJsToggle";
import projectStyles from "@/components/project/project.module.scss";

import styles from "./homepage.module.scss";

/**
 * From this window width up no project title reaches the corner logo or
 * the nav, so nothing is watched.
 */
export const NAV_COVER_MAX_WIDTH = 1800;

/** The attribute set on the corner logo's header and the nav while covered. */
export const COVERED_ATTRIBUTE = "data-covered";

/**
 * How far above and below a corner element a title counts as over it, in
 * px, so the fade starts as the title approaches rather than as it lands.
 */
const REACH = 30;

/**
 * Fades the corner logo and the About link while a project title, or the
 * about section's, scrolls over them, so the title stays readable (`[data-covered]` in the header's
 * and nav's stylesheets), each on its own: a title that only reaches the
 * logo leaves the link alone.
 *
 * It costs nothing per frame. An `IntersectionObserver` can't test two
 * elements against each other, but its root, the window, can be shrunk
 * with negative `rootMargin`s to exactly the fixed element's box, and then
 * a title intersects the root only while it's over that element. One
 * observer per corner element watches every title's letters (the SVG, as
 * the heading's box reaches down over the video). The browser works the
 * intersections out off the main thread and calls back only at a
 * crossing. The margins are measured once, and again when the document's
 * size changes.
 *
 * Nothing is watched below `NAV_COVER_MAX_WIDTH`, where no title reaches
 * the corners, until enhanced, or with the panel's No JS on.
 */
export function NavCover() {
  const { enhanced } = useEnhanced("cover");

  React.useEffect(() => {
    if (!enhanced) return;
    const page = document.documentElement;
    const logo = document.querySelector<HTMLElement>(`.${headerStyles.header}`);
    // The About link, the wider word: "Work" shows in its place at the
    // about section, no wider and with the same right edge, so it's within
    // the same box.
    const link = document.querySelector<HTMLElement>(
      `.${styles.nav} .${styles.navLink}`,
    );
    // The projects' titles and the about section's "Hi".
    const titles = Array.from(
      page.querySelectorAll<SVGSVGElement>(
        `.${projectStyles.title} svg, .${aboutStyles.title} svg`,
      ),
    );
    const corners = [logo, link].filter((el) => el !== null);
    if (corners.length === 0 || titles.length === 0) return;

    let observers: IntersectionObserver[] = [];
    const stop = () => {
      for (const observer of observers) observer.disconnect();
      observers = [];
      for (const corner of corners) corner.removeAttribute(COVERED_ATTRIBUTE);
    };
    const start = () => {
      stop();
      if (page.clientWidth >= NAV_COVER_MAX_WIDTH) return;
      observers = corners.map((corner) => watch(corner, titles, page));
    };

    // The document's size changes with the window's, and so do the corners'
    // places, in rem; measured from the laid-out elements, not the window.
    const resize = new ResizeObserver(start);
    resize.observe(page);
    return () => {
      resize.disconnect();
      stop();
    };
  }, [enhanced]);

  return null;
}

/**
 * Sets `COVERED_ATTRIBUTE` on the fixed `corner` while any of `titles`
 * overlaps its box, or comes within `REACH` of it above or below, with an
 * observer whose root is the window shrunk to that box. The box is read
 * now, so call again once it moves.
 */
function watch(
  corner: HTMLElement,
  titles: Element[],
  page: HTMLElement,
): IntersectionObserver {
  // Fixed, so its box is already in the window's coordinates, which the
  // root's margins are inset from. Past the window's edge, where the reach
  // takes it near the top, the margin grows the root instead.
  const box = corner.getBoundingClientRect();
  const inset = (edge: number) => `${-Math.floor(edge)}px`;
  const over = new Set<Element>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) over.add(entry.target);
        else over.delete(entry.target);
      }
      if (over.size > 0) corner.setAttribute(COVERED_ATTRIBUTE, "");
      else corner.removeAttribute(COVERED_ATTRIBUTE);
    },
    {
      rootMargin: [
        inset(box.top - REACH),
        inset(page.clientWidth - box.right),
        inset(page.clientHeight - box.bottom - REACH),
        inset(box.left),
      ].join(" "),
    },
  );
  for (const title of titles) observer.observe(title);
  return observer;
}
