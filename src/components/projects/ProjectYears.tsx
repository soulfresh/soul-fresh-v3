"use client";

import React from "react";

import { cssEasing } from "@/components/motion/easings";
import { googleFontsUrl } from "@/fonts/googleFonts";
import { useCssFlag } from "@/components/motion/useCssFlag";
import { useEnhanced } from "@/components/panel/NoJsToggle";
import { useProjectSettings } from "@/components/project/ProjectSettings";

import styles from "./projects.module.scss";

/**
 * How many of the years still to come, after the focused one, show fully,
 * and over how many more the rest fade out, so they don't crowd the corner
 * logo above them.
 */
const SHOWN_AHEAD = 3;
const FADE_AHEAD = 3;

/**
 * The projects' years, oldest first, each once, in a layer fixed behind
 * the projects. As the page scrolls down the years drift down, the other
 * way to the projects and a fraction as far (`years.rate` in the
 * `ProjectSettings` it must be inside), so they seem to pass behind them.
 * They're centred on the window when its middle is halfway between the
 * first and last projects'. The year of the
 * project crossing the middle of the window grows, and the years before
 * and after it part to make room, as if it were passing from one list to
 * the other. Above the first project and below the last, none is focused.
 * The years still to come, older ones above, fade out from the fourth past
 * the focused year, or past the first project's before one is focused, so
 * they don't crowd the corner logo (see `SHOWN_AHEAD`). Below the last
 * project, with none to come, they all show.
 * Their Google font, their blend with the background behind
 * them, their size while not focused, how wide the focused year grows, as
 * a percentage of the window's width, and the easing and duration of
 * their growing and parting come from the `ProjectSettings`. Their colour
 * and opacity, and a blend over the settings', come from the brightness
 * preset, as custom properties on the root (see `useColouring`).
 *
 * `projects` are the ids of the projects' elements, with their years.
 *
 * Decoration only: the years are rendered once enhanced, so not without
 * JavaScript, and only where the layer's CSS sets `--years: on`, on large
 * screens; elsewhere the layer is hidden and empty, and nothing watches
 * the scroll or loads the font. With reduced motion they stay centred, and
 * the focused year grows without animating.
 */
export function ProjectYears({
  projects,
}: {
  projects: { id: string; year: string | number }[];
}) {
  const { enhanced } = useEnhanced("years");
  const {
    years: { font, rate, blend, outScale, width, easing, duration },
  } = useProjectSettings();
  const layerRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLOListElement>(null);
  const shown = useCssFlag(layerRef, "--years");
  const active = enhanced && shown;
  const [focused, setFocused] = React.useState<string>();
  // Whether the middle of the window is below the last project.
  const [past, setPast] = React.useState(false);
  const [sizes, setSizes] = React.useState<Sizes>();
  const years = [...new Set(projects.map((p) => String(p.year)))].sort(
    (a, b) => Number(a) - Number(b),
  );

  // Focus the year of whichever project crosses the middle of the window,
  // keeping the last one while the middle is in a gap between them, and
  // none while it's above the first project or below the last.
  React.useEffect(() => {
    if (!active) return;
    const yearOf = new Map(projects.map((p) => [p.id, String(p.year)]));
    const elements = projects
      .map(({ id }) => document.getElementById(id))
      .filter((element) => element !== null);
    const first = elements[0];
    const last = elements[elements.length - 1];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setFocused(yearOf.get(entry.target.id));
        }
        // The root is the line across the middle of the window. Checked
        // on every crossing, not just the first and last projects', since
        // a fast scroll can jump past them without either crossing it.
        const middle = entries[0]?.rootBounds?.top;
        if (middle === undefined || !first || !last) return;
        const below = last.getBoundingClientRect().bottom < middle;
        if (first.getBoundingClientRect().top > middle || below) {
          setFocused(undefined);
        }
        setPast(below);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const element of elements) observer.observe(element);
    return () => observer.disconnect();
  }, [active, projects]);

  // Drift the years against the scroll, from centred on the window when
  // its middle is halfway between the first and last projects' middles.
  React.useEffect(() => {
    const list = listRef.current;
    if (!active || !list) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const first = document.getElementById(projects[0]?.id ?? "");
    const last = document.getElementById(projects.at(-1)?.id ?? "");
    if (!first || !last) return;

    // Halfway between the projects' middles, down the page, measured when
    // the page's size changes rather than as it scrolls.
    let centre = 0;
    const measure = () => {
      centre = (middleOnPage(first) + middleOnPage(last)) / 2;
    };
    let frame = 0;
    const update = () => {
      frame = 0;
      const { clientHeight } = document.documentElement;
      const offset = window.scrollY + clientHeight / 2 - centre;
      list.style.setProperty("--years-offset", `${offset * rate}px`);
    };
    // Coalesce scroll and resize events into one measurement per frame.
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    measure();
    update();
    const resize = new ResizeObserver(() => {
      measure();
      schedule();
    });
    resize.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      list.style.removeProperty("--years-offset");
    };
  }, [active, projects, rate]);

  // Measure the window, and each year at its natural size, so the focused
  // one can grow to a fraction of the window's width.
  React.useEffect(() => {
    const layer = layerRef.current;
    const list = listRef.current;
    if (!active || !layer || !list) return;
    const items = Array.from(list.children) as HTMLElement[];
    // Layout sizes, which the years' transforms don't change.
    const measure = () =>
      setSizes({
        window: layer.offsetWidth,
        years: items.map((item) => item.offsetWidth),
      });
    const observer = new ResizeObserver(measure);
    observer.observe(layer);
    for (const item of items) observer.observe(item);
    return () => observer.disconnect();
  }, [active]);

  const focus = focused ? years.indexOf(focused) : -1;
  // The year the ones to come are counted from: the focused one, the
  // first project's above the projects, or the oldest below them, so none
  // fade.
  const from =
    focus >= 0
      ? focus
      : past
        ? 0
        : years.indexOf(String(projects[0]?.year ?? ""));
  // How many times larger the focused year is, to be `width` percent
  // of the window wide; 1 until measured.
  const scale =
    focus >= 0 && sizes?.years[focus]
      ? ((width / 100) * sizes.window) / sizes.years[focus]
      : 1;

  return (
    <div
      ref={layerRef}
      className={styles.years}
      style={
        {
          // A brightness preset's blend, set on the root, wins.
          mixBlendMode: `var(--years-blend, ${blend})` as string,
          "--years-out-scale": outScale,
          "--years-scale": scale,
          "--years-easing": cssEasing(easing),
          "--years-duration": `${duration}s`,
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      {/* The layer is always there, so its flag can be read; the years
          only once they show. */}
      {active && (
        <>
          <link
            rel="stylesheet"
            href={googleFontsUrl([font])}
            precedence="default"
          />
          <ol ref={listRef} style={{ fontFamily: `"${font}"` }}>
            {years.map((year, i) => (
              <li
                key={year}
                className={yearClass(i, focus)}
                style={{ opacity: aheadOpacity(from - i) }}
              >
                {year}
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}

/**
 * How far down the page `element`'s middle is, in px, by layout, so
 * transforms on it, or on what holds it, don't move it.
 */
function middleOnPage(element: HTMLElement) {
  let top = element.offsetHeight / 2;
  for (
    let e: HTMLElement | null = element;
    e;
    e = e.offsetParent as HTMLElement | null
  ) {
    top += e.offsetTop;
  }
  return top;
}

/** The window's width, and each year's at its natural size, in px. */
interface Sizes {
  window: number;
  years: number[];
}

/**
 * The opacity of the year `ahead` years still to come past the one
 * they're counted from: full for the first `SHOWN_AHEAD`, then fading out
 * over `FADE_AHEAD`. Years already passed (`ahead` below 0) show fully.
 */
function aheadOpacity(ahead: number) {
  return Math.min(1, Math.max(0, 1 - (ahead - SHOWN_AHEAD) / FADE_AHEAD));
}

/**
 * The class of the `index`th year, with the year at `focus` focused: the
 * years before it move up out of its way, and those after it down. None
 * move while no year is focused (`focus` is -1).
 */
function yearClass(index: number, focus: number) {
  if (focus < 0) return undefined;
  if (index < focus) return styles.before;
  if (index > focus) return styles.after;
  return styles.focused;
}
