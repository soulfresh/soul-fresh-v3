"use client";

import type React from "react";

import { Header } from "../(prototypes)/header/Header";
import type { HeaderSettings } from "../(prototypes)/header/settings";

import { PRESET_ATTRIBUTE } from "./choices";
import { usePageChoice } from "./usePageChoice";

/**
 * The `Header`, moving by whichever of `presets` the page's script chose
 * (see `RandomChoiceScript`), the first until hydrated. The page's
 * stylesheet lays it out by the same choice (`layoutRules`), so it's laid
 * out before it's drawn.
 */
export function HomepageHeader({
  presets,
  ...props
}: Omit<React.ComponentProps<typeof Header>, "settings" | "inlineLayout"> & {
  presets: HeaderSettings[];
}) {
  const index = Number(usePageChoice(PRESET_ATTRIBUTE, "0"));
  return (
    <Header
      {...props}
      settings={presets[index] ?? presets[0]}
      inlineLayout={false}
    />
  );
}
