"use client";

import { useNearView } from "@/components/motion/useNearView";
import { DetailsFade } from "@/components/project/DetailsFade";
import { useProjectSettings } from "@/components/project/ProjectSettings";

/**
 * Fades each of the about section's blocks of text (the elements with the
 * ids `blockIds`) in and out on its own by where its top is on screen, as
 * the project details fade (`DetailsFade`), eased as the
 * `ProjectSettingsProvider` it must be inside eases the reveal. Each block
 * is its own scope: the fade's lengths come from its CSS, inherited from
 * the section (`about.module.scss`), and `--details-lift` goes on the
 * block. Only runs while the section (the element with the id `scopeId`)
 * is near the screen (see `useNearView`). Renders nothing.
 */
export function AboutMotion({
  scopeId,
  blockIds,
}: {
  /** The section, which holds the blocks. */
  scopeId: string;
  /** The blocks that fade. */
  blockIds: string[];
}) {
  const { reveal } = useProjectSettings();
  const near = useNearView(scopeId);

  return blockIds.map((id) => (
    <DetailsFade
      key={id}
      scopeId={id}
      easing={reveal.scaleEasing}
      near={near}
    />
  ));
}
