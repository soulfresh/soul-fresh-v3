"use client";

import { NoJsToggle, useEnhanced } from "../NoJsToggle";
import { Panel } from "../Panel";

/** The homepage's settings panel, rendered only in development. */
export function HomepageSettings() {
  const { jsOff } = useEnhanced();

  return (
    <Panel>
      <NoJsToggle checked={jsOff} />
    </Panel>
  );
}
