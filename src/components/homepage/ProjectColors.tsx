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
 * details can darken it for their labels. The gradient fills the page, so
 * what's behind a title is fixed by where it sits down the page, not by
 * the scroll; this samples it at the middle of the title's letters at
 * rest.
 *
 * Render it beside the `BackgroundGradient` of `count` hues, in the
 * element the gradient fills. The gradient's hue offset comes from the
 * `data-hue-offset` of an element around it, which a script can set
 * before the page is drawn.
 *
 * Measured once enhanced, and again whenever the page's size changes.
 * Until then, or with the panel's No JS on, the titles stay blended and
 * the company and links black. Renders a hidden element to find the page
 * by.
 */
export function ProjectColors({ count }: { count: number }) {
  const { enhanced } = useEnhanced("colors");
  const ref = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    const page = ref.current?.parentElement;
    if (!enhanced || !page) return;
    const hueOffset = Number(
      page.closest<HTMLElement>("[data-hue-offset]")?.dataset.hueOffset ?? 0,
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

  return <span ref={ref} hidden />;
}
