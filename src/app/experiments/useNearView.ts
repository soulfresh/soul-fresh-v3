"use client";

import React from "react";

/**
 * Whether the element with the id `id` is within `margin` of the viewport,
 * above or below, as a CSS length or a percentage of the viewport's
 * height: a screen by default. False on the server and until first
 * observed.
 *
 * Scroll-driven motion can run only while this is true, so a page of many
 * projects only animates the few near the screen, and the rest sit at
 * rest. A screen's margin starts them before they scroll into view, so
 * the switch is never seen.
 */
export function useNearView(id: string | undefined, margin = "100%") {
  const [near, setNear] = React.useState(false);
  React.useEffect(() => {
    const element = id && document.getElementById(id);
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => setNear(entry.isIntersecting),
      { rootMargin: `${margin} 0px` },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [id, margin]);
  return near;
}
