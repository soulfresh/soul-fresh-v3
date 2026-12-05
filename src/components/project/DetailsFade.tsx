"use client";

import React from "react";

import { easings, type EasingName } from "@/components/motion/easings";
import { useCssFlag } from "@/components/motion/useCssFlag";
import { useEnhanced } from "@/components/panel/NoJsToggle";
import { easeProgress } from "@/components/reveal/revealMotion";

/**
 * Fades the details in the element with the id `scopeId` in and out by
 * where their top is on screen. They start to fade in once it's
 * `--details-fade-in` above the bottom of the window, and to fade out once
 * it's only `--details-fade-out` below the top, each over
 * `--details-fade-distance` of scroll, all px lengths the scope's CSS
 * sets, so its media queries can choose them for each layout. The fade is
 * eased by `easing`, and eases after the scroll as the video's motion
 * does. Sets `--details-lift`, 0 to 1, on the scope, so `ScrollSpring`'s
 * copy of the details fades with them, and `data-details-faded` while it's
 * under a half, so clicks go through them to what's behind, such as the
 * logo. Renders nothing.
 *
 * Their own place rather than the video's, as where the details sit under
 * the video, a long description can be only just on screen when the video
 * starts to leave it, so fading with the video would take it away as it's
 * read.
 *
 * Measures the details where they sit in the page, the original marked
 * `data-scroll-spring`, not the copy, so the spring doesn't sway the fade.
 * Only once enhanced, without reduced motion, where the scope's CSS sets
 * `--details-fade: on` (so a media query can choose the screens, and
 * phones, whose CSS ignores the fade, skip measuring for it), and while
 * the scope is `near` the screen, which the caller measures (see
 * `useNearView` and `ProjectMotion`); otherwise the details stay opaque.
 */
export function DetailsFade({
  scopeId,
  easing,
  near,
}: {
  scopeId: string;
  easing: EasingName;
  /** Whether the scope is near the screen. */
  near: boolean;
}) {
  const { enhanced } = useEnhanced("details");
  const fadeOn = useCssFlag(scopeId, "--details-fade");
  const active = enhanced && fadeOn && near;

  React.useEffect(() => {
    const scope = document.getElementById(scopeId);
    // `ScrollSpring` takes the attribute off its copy.
    const details = scope?.querySelector<HTMLElement>("[data-scroll-spring]");
    if (!active || !scope || !details) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Where the fades start, and how long they take, from the CSS, read
    // again as the window resizes, since a media query may change them.
    let fade = readFade(scope);
    // How far faded in, 0 to 1, by where the details' top is.
    const target = () => {
      const { top } = details.getBoundingClientRect();
      const bottom = document.documentElement.clientHeight;
      const fadeIn = (bottom - fade.in - top) / fade.distance;
      const fadeOut = (top - fade.out) / fade.distance + 1;
      return Math.min(1, Math.max(0, Math.min(fadeIn, fadeOut)));
    };
    // The fade shown, easing after the scroll's; starts where the scroll
    // puts it, so nothing animates on load.
    let progress = target();
    let lastTime = 0;

    let frame = 0;
    const update = (time?: number) => {
      frame = 0;
      const goal = target();
      const dt = time && lastTime ? (time - lastTime) / 1000 : 0;
      lastTime = time ?? 0;
      progress = easeProgress(progress, goal, dt);
      const lift = easings[easing](progress);
      scope.style.setProperty("--details-lift", `${lift}`);
      scope.toggleAttribute("data-details-faded", lift < 0.5);

      // Keep easing until caught up; the next scroll starts it again.
      if (progress !== goal) {
        frame = requestAnimationFrame(update);
      } else {
        lastTime = 0;
      }
    };
    // Coalesce scroll and resize events into one measurement per frame.
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    const resize = () => {
      fade = readFade(scope);
      schedule();
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", resize);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", resize);
      scope.style.removeProperty("--details-lift");
      scope.removeAttribute("data-details-faded");
    };
  }, [scopeId, easing, active]);

  return null;
}

/** The scope's fade lengths, in px (see `DetailsFade`). */
function readFade(scope: HTMLElement) {
  const style = getComputedStyle(scope);
  const px = (name: string) => parseFloat(style.getPropertyValue(name)) || 0;
  return {
    in: px("--details-fade-in"),
    out: px("--details-fade-out"),
    // Never 0, which would divide by 0; a jump instead.
    distance: Math.max(1, px("--details-fade-distance")),
  };
}
