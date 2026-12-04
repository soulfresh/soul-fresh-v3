"use client";

import React from "react";

import { useEnhanced } from "../../NoJsToggle";
import { useNearView } from "../../useNearView";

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
 * Whether the CSS of the element with the id `scopeId` sets
 * `--scroll-spring: on`, checked again as the window resizes, since a
 * media query may set it; false on the server.
 */
function useSpringOn(scopeId: string) {
  return React.useSyncExternalStore(
    (onChange) => {
      window.addEventListener("resize", onChange);
      return () => window.removeEventListener("resize", onChange);
    },
    () => {
      const scope = document.getElementById(scopeId);
      return (
        !!scope &&
        getComputedStyle(scope).getPropertyValue("--scroll-spring").trim() ===
          "on"
      );
    },
    () => false,
  );
}

/**
 * Hangs the elements in the element with the id `scopeId` that are marked
 * `data-scroll-spring` on springs, each with the same `spring` settings, so
 * they trail the page as it scrolls. Each scroll leaves them where they
 * were on screen, and their springs pull them back to their place with
 * some momentum: a quick scroll leaves them catching up, and shaking the
 * page up and down shows them swinging behind it. Changing `spring` takes
 * effect without resetting them. Renders nothing.
 *
 * Phones scroll the page on their own thread, drawing each frame at the
 * new scroll position before the script can offset the element, so an
 * element that scrolls with the page jumps back and forth. Instead, each
 * element is copied, right after itself, into a layer fixed to the
 * viewport, which only the script moves: to the original's place on
 * screen, plus its spring's offset. The original stays in the page,
 * hidden and inert, to hold its place and give the copy its position and
 * width, so the layout still comes from CSS. The copy is static, so the
 * element must have no state of its own.
 *
 * The scope's CSS turns the springs on by setting `--scroll-spring: on`,
 * so a media query in its Sass module can choose the screens they run on;
 * resizing across it takes the copies away or puts them back. Without it,
 * without JavaScript or with reduced motion, the originals sit in place.
 * They do too while the scope is away from the screen (see
 * `useNearView`), so a long list only springs and copies the few near it;
 * the copies come and go out of sight.
 */
export function ScrollSpring({
  scopeId,
  spring: settings,
}: {
  scopeId: string;
  spring: SpringSettings;
}) {
  const { enhanced } = useEnhanced("spring");
  const springOn = useSpringOn(scopeId);
  const near = useNearView(scopeId);
  const active = enhanced && springOn && near;
  // Read by the running simulation, so changes apply without restarting it.
  const settingsRef = React.useRef(settings);
  React.useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  React.useEffect(() => {
    const scope = document.getElementById(scopeId);
    if (!active || !scope) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const springs = Array.from(
      scope.querySelectorAll<HTMLElement>("[data-scroll-spring]"),
      (original) => {
        const copy = original.cloneNode(true) as HTMLElement;
        copy.removeAttribute("data-scroll-spring");
        Object.assign(copy.style, {
          position: "fixed",
          top: "0",
          left: "0",
          margin: "0",
        });
        original.after(copy);
        // Out of sight, and out of reach of focus and screen readers, which
        // find the copy in its place instead.
        original.style.visibility = "hidden";
        original.inert = true;
        return { original, copy, offset: 0, velocity: 0 };
      },
    );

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
        // Where the original's place is on screen now, which moves with
        // every scroll even once the spring has settled.
        const { left, top, width } = spring.original.getBoundingClientRect();
        spring.copy.style.width = `${width}px`;
        spring.copy.style.transform = `translate(${left}px, ${top + spring.offset}px)`;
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

    // Place the copies now, and again whenever the layout might have moved
    // the originals without a scroll.
    start();
    const resize = new ResizeObserver(start);
    resize.observe(scope);
    for (const { original } of springs) resize.observe(original);
    window.addEventListener("scroll", start, { passive: true });
    window.addEventListener("resize", start);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", start);
      window.removeEventListener("resize", start);
      for (const { original, copy } of springs) {
        copy.remove();
        original.style.removeProperty("visibility");
        original.inert = false;
      }
    };
  }, [scopeId, active]);

  return null;
}
