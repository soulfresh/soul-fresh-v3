import { logos } from "@/logos";

import { HeaderPrototype } from "./HeaderPrototype";
import { LogoChoice, LogoSprite } from "./LogoChoice";
import { PRESETS } from "./presets";

import styles from "./header.module.scss";

/**
 * The homepage header's resting state, rendered on the server with no
 * JavaScript: a large logo with the tagline under it, scrolling away with
 * the page, and a small logo fixed in the top-left corner. With
 * JavaScript, the logo enters and moves between the two places.
 */
export default function HeaderExperiment() {
  // logos.json is built from saved.json, which can be emptied.
  if (logos.logos.length === 0) {
    return (
      <p>
        No saved logos. Save a combination in the logo experiment, then run{" "}
        <code>yarn cli fonts</code>.
      </p>
    );
  }
  if (PRESETS.length === 0) {
    return <p>No presets. Save one in the settings panel.</p>;
  }

  // Drawn here, on the server, so the glyph data stays in the HTML; the
  // moving logo reads its letters back from them.
  return (
    <>
      <LogoSprite />
      <HeaderPrototype
        restingLogo={
          <LogoChoice className={styles.heroLogo} title="Soul Fresh" />
        }
        cornerLogo={<LogoChoice />}
        logoOptions={logos.logos.map((l) => ({
          id: l.id,
          label: `${l.words.soul.fontKey} + ${l.words.fresh.fontKey}`,
        }))}
      />
    </>
  );
}
