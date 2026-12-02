import { logos } from "@/logos";

import { Home } from "./Home";
import { PRESETS } from "./presets";
import { Tagline } from "./Tagline";

import styles from "./home.module.scss";

/**
 * The homepage's resting state, rendered on the server with no JavaScript: a
 * large logo with the tagline under it, scrolling away with the page, and a
 * small logo fixed in the top-left corner. With JavaScript, the logo enters
 * and moves between the two places as the intro prototype moves it.
 */
export default function HomeExperiment() {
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
    return <p>No intro presets. Save one in the intro prototype.</p>;
  }

  // The SVG tagline doesn't change with the settings, so it stays a server
  // component, passed through the client one.
  return <Home tagline={<Tagline className={styles.tagline} />} />;
}
