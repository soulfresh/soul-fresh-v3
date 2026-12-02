"use client";

import React from "react";

import { useEnhanced } from "../../NoJsToggle";

export interface SpringSettings {
  /** How hard it pulls back to its place. Lower trails further and slower. */
  stiffness: number;
  /** 1 settles without overshooting; lower overshoots more. */
  dampingRatio: number;
}

export const DEFAULT_SPRING: SpringSettings = {
  stiffness: 400,
  dampingRatio: 1.5,
};

/**
 * The longest step the simulation takes, in seconds, so a dropped frame
 * or a background tab doesn't fling the springs.
 */
const MAX_STEP = 1 / 30;

/**
 * Each frame is simulated in steps no longer than this, in seconds, so
 * stiff, heavily damped springs stay stable at any frame rate.
 */
const SUBSTEP = 1 / 240;

/** Below these, in px and px/s, a spring has settled. */
const REST_OFFSET = 0.1;
const REST_VELOCITY = 1;

/**
 * Hangs the elements in the element with the id `scopeId` that are marked
 * `data-scroll-spring` on springs, each with the same `spring` settings, so
 * they trail the page as it scrolls. Each scroll leaves them where they
 * were on screen, and their springs pull them back to their place with
 * some momentum: a quick scroll leaves them catching up, and shaking the
 * page up and down shows them swinging behind it. Changing `spring` takes
 * effect without resetting them. Renders nothing.
 *
 * The offset goes in `--spring-y`, which the element's CSS reads. Without
 * it, without JavaScript or with reduced motion, they sit in place.
 */
export function ScrollSpring({
  scopeId,
  spring: settings,
}: {
  scopeId: string;
  spring: SpringSettings;
}) {
  const { enhanced } = useEnhanced();
  // Read by the running simulation, so changes apply without restarting it.
  const settingsRef = React.useRef(settings);
  React.useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  React.useEffect(() => {
    const scope = document.getElementById(scopeId);
    if (!enhanced || !scope) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const springs = Array.from(
      scope.querySelectorAll<HTMLElement>("[data-scroll-spring]"),
    ).map((el) => ({ el, offset: 0, velocity: 0 }));

    let frame = 0;
    let lastTime = 0;
    let lastScroll = window.scrollY;

    const step = (time: number) => {
      const dt = lastTime ? Math.min((time - lastTime) / 1000, MAX_STEP) : 0;
      lastTime = time;
      // The page moved this far up the screen, so leave each element where
      // it was by moving it as far down from its place.
      const scrolled = window.scrollY - lastScroll;
      lastScroll = window.scrollY;

      let moving = false;
      const { stiffness, dampingRatio } = settingsRef.current;
      const damping = 2 * dampingRatio * Math.sqrt(stiffness);
      for (const spring of springs) {
        spring.offset += scrolled;
        // Semi-implicit Euler, in substeps.
        const steps = Math.ceil(dt / SUBSTEP);
        for (let i = 0; i < steps; i++) {
          const h = dt / steps;
          spring.velocity +=
            (-stiffness * spring.offset - damping * spring.velocity) * h;
          spring.offset += spring.velocity * h;
        }
        if (
          Math.abs(spring.offset) < REST_OFFSET &&
          Math.abs(spring.velocity) < REST_VELOCITY
        ) {
          spring.offset = 0;
          spring.velocity = 0;
        } else {
          moving = true;
        }
        spring.el.style.setProperty("--spring-y", `${spring.offset}px`);
      }

      // Run only while something is moving; the next scroll starts it again.
      if (moving) {
        frame = requestAnimationFrame(step);
      } else {
        frame = 0;
        lastTime = 0;
      }
    };
    const start = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };

    window.addEventListener("scroll", start, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", start);
      for (const { el } of springs) el.style.removeProperty("--spring-y");
    };
  }, [scopeId, enhanced]);

  return null;
}
