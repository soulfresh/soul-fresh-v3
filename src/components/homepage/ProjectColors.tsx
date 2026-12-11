"use client";

import React from "react";

import { rainbowColorAt } from "@/components/background-gradient";

import aboutStyles from "@/components/about/about.module.scss";
import { useEnhanced } from "@/components/panel/NoJsToggle";
import projectStyles from "@/components/project/project.module.scss";

/**
 * Colours each project (`--project-color` and `data-colored`, see
 * `Project`), and the about section (`--about-color`, see `About`), with
 * the inverse of the gradient behind its title, 255 minus each channel:
 * the colour the title's white exclusion blend shows until then, and the
 * colour the corner logo's blend shows over the same stretch of the
 * gradient, so the title can be drawn in it instead, unblended, and the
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
 * Until then, or with the panel's No JS on, the project titles stay
 * blended and the company and links black, and the about section keeps
 * the colour the page gave it (`HueStyles`' estimate).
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
    // Each title, the element its colour goes on, the property, and what
    // the property was, to put back.
    const titles = Array.from(
      page.querySelectorAll<SVGSVGElement>(
        `.${projectStyles.title} svg, .${aboutStyles.title} svg`,
      ),
    ).flatMap((svg) => {
      const scope = svg.closest<HTMLElement>(`article, .${aboutStyles.about}`);
      if (!scope) return [];
      const property = scope.matches("article")
        ? "--project-color"
        : "--about-color";
      return [
        { svg, scope, property, was: scope.style.getPropertyValue(property) },
      ];
    });

    const measure = () => {
      const { top, height } = page.getBoundingClientRect();
      if (height === 0) return;
      for (const { svg, scope, property } of titles) {
        const box = svg.getBoundingClientRect();
        const fraction = (box.top + box.height / 2 - top) / height;
        const [r, g, b] = rainbowColorAt(count, hueOffset, fraction).map((c) =>
          Math.round(255 - c),
        );
        scope.style.setProperty(property, `rgb(${r} ${g} ${b})`);
        scope.dataset.colored = "true";
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(page);
    return () => {
      observer.disconnect();
      for (const { scope, property, was } of titles) {
        if (was) {
          scope.style.setProperty(property, was);
        } else {
          scope.style.removeProperty(property);
          delete scope.dataset.colored;
        }
      }
    };
  }, [enhanced, count]);

  return null;
}
