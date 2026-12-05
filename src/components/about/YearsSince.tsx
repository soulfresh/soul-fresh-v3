"use client";

import React from "react";

// The year doesn't change while the page is open, so there's nothing to
// watch.
const noSubscribe = () => () => {};

/**
 * The years from `since` to now. The server renders them to `builtIn`, the
 * year the page was built, which is what readers without JavaScript see;
 * once hydrated, the browser counts to the current year, so a page built
 * last year still shows the right number.
 */
export function YearsSince({
  since,
  builtIn,
}: {
  since: number;
  builtIn: number;
}) {
  const year = React.useSyncExternalStore(
    noSubscribe,
    () => new Date().getFullYear(),
    () => builtIn,
  );
  return <>{year - since}</>;
}
