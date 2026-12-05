"use client";

import React from "react";

// Every flag shares one resize listener, added with the first subscriber
// and removed with the last, rather than one per project. Only a change of
// width reaches the flags: their media queries are all on width, and a
// phone's toolbar collapsing and expanding resizes the window's height on
// nearly every scroll.
const subscribers = new Set<() => void>();
let width = 0;
function subscribe(check: () => void) {
  if (subscribers.size === 0) {
    width = window.innerWidth;
    window.addEventListener("resize", notify);
  }
  subscribers.add(check);
  return () => {
    subscribers.delete(check);
    if (subscribers.size === 0) window.removeEventListener("resize", notify);
  };
}
function notify() {
  if (window.innerWidth === width) return;
  width = window.innerWidth;
  for (const check of subscribers) check();
}

/**
 * Whether the CSS of `target`, an element's id or a ref to it, sets the
 * custom property `name` to `on`, so a media query in a Sass module can
 * choose the screens an enhancement runs on, and the JavaScript stays off
 * where the CSS ignores it. Read once mounted, and again as the window
 * resizes; false on the server and until then. The element may be hidden
 * (`display: none`); its computed style still resolves.
 */
export function useCssFlag(
  target: string | React.RefObject<Element | null>,
  name: string,
) {
  const [on, setOn] = React.useState(false);
  React.useEffect(() => {
    const check = () => {
      const element =
        typeof target === "string"
          ? document.getElementById(target)
          : target.current;
      setOn(
        !!element &&
          getComputedStyle(element).getPropertyValue(name).trim() === "on",
      );
    };
    check();
    return subscribe(check);
  }, [target, name]);
  return on;
}
