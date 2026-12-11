"use client";

import { useNearView } from "@/components/motion/useNearView";
import { DetailsFade } from "@/components/project/DetailsFade";
import { useProjectSettings } from "@/components/project/ProjectSettings";

/**
 * Fades each of the about section's blocks of text in and out on its own
 * by where its top is on screen, as the project details fade
 * (`DetailsFade`). The text blocks (the elements with the ids `blockIds`)
 * fade linearly with the scroll, so they're fully in as soon as they look
 * it, for the title that rises by the intro's fade (see `AboutTitle`);
 * the lists (`listIds`), which wipe open by the same lift, are eased as
 * the `ProjectSettingsProvider` it must be inside eases the reveal. Each
 * block is its own scope: the fade's lengths come from its CSS, inherited
 * from the section (`about.module.scss`), and `--details-lift` goes on
 * the block. Only runs while the section (the element with the id
 * `scopeId`) is near the screen (see `useNearView`). Renders nothing.
 */
export function AboutMotion({
  scopeId,
  blockIds,
  listIds,
}: {
  /** The section, which holds the blocks. */
  scopeId: string;
  /** The blocks of text that fade. */
  blockIds: string[];
  /** The lists, which fade and wipe open, eased. */
  listIds: string[];
}) {
  const { reveal } = useProjectSettings();
  const near = useNearView(scopeId);

  return (
    <>
      {blockIds.map((id) => (
        <DetailsFade key={id} scopeId={id} easing="linear" near={near} />
      ))}
      {listIds.map((id) => (
        <DetailsFade
          key={id}
          scopeId={id}
          easing={reveal.scaleEasing}
          near={near}
        />
      ))}
    </>
  );
}
