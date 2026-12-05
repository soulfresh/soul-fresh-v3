import { logos } from "@/logos";

import { layoutTagline } from "@/components/header/calSansLayout";
import { HeaderPrototype } from "./HeaderPrototype";
import { DEFAULT_LOGO, LogoChoice, LogoSprite } from "@/components/header/LogoChoice";
import { PRESETS } from "@/components/header/presets";

import styles from "@/components/header/header.module.scss";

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

  // Drawn and laid out here, on the server, so the glyph data stays out of
  // the browser's JavaScript: the moving logo reads its letters back from
  // the page, and the tagline gets its letters as path data.
  return (
    <>
      <LogoSprite />
      <HeaderPrototype
        restingLogo={
          <LogoChoice className={styles.heroLogo} title="Soul Fresh" />
        }
        cornerLogo={<LogoChoice />}
        taglineLayout={layoutTagline()}
        logoOptions={logos.logos.map((l) => ({
          id: l.id,
          label: `${l.words.soul.fontKey} + ${l.words.fresh.fontKey}`,
        }))}
        defaultLogo={DEFAULT_LOGO}
      />
    </>
  );
}
