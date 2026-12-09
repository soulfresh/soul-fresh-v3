"use client";

import React from "react";

import { rainbowColorAt } from "@/components/background-gradient";

import { useEnhanced } from "@/components/panel/NoJsToggle";
import projectStyles from "@/components/project/project.module.scss";

/**
 * Colours each project (`--project-color` and `data-colored`, see
 * `Project`) with the inverse of the gradient behind its title, 255 minus
 * each channel: the colour the title's white exclusion blend shows until
 * then, so the title can be drawn in it instead, unblended, and the
 * details can darken it for their labels. The gradient runs the page's
 * height, so what's behind a title is fixed by where it sits down the
 * page, not by the scroll; this samples it at the middle of the title's
 * letters at rest.
 *
 * Render it in a page with the `BackgroundGradient` of `count` hues. The
 * gradient's hue offset comes from the page's `data-hue-offset`, which a
 * script can set before the page is drawn.
 *
 * Measured once enhanced, and again whenever the body's size changes.
 * Until then, or with the panel's No JS on, the titles stay blended and
 * the company and links black.
 */
export function ProjectColors({ count }: { count: number }) {
  const { enhanced } = useEnhanced("colors");

  React.useEffect(() => {
    if (!enhanced) return;
    const page = document.body;
    const hueOffset = Number(
      document.querySelector<HTMLElement>("[data-hue-offset]")?.dataset
        .hueOffset ?? 0,
    );
    const titles = Array.from(
      page.querySelectorAll<SVGSVGElement>(`.${projectStyles.title} svg`),
    );

    const measure = () => {
      const { top, height } = page.getBoundingClientRect();
      if (height === 0) return;
      for (const svg of titles) {
        const project = svg.closest("article");
        if (!project) continue;
        const box = svg.getBoundingClientRect();
        const fraction = (box.top + box.height / 2 - top) / height;
        const [r, g, b] = rainbowColorAt(count, hueOffset, fraction).map((c) =>
          Math.round(255 - c),
        );
        project.style.setProperty("--project-color", `rgb(${r} ${g} ${b})`);
        project.dataset.colored = "true";
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(page);
    return () => {
      observer.disconnect();
      for (const svg of titles) {
        const project = svg.closest("article");
        project?.style.removeProperty("--project-color");
        delete project?.dataset.colored;
      }
    };
  }, [enhanced, count]);

  return null;
}
