import { About } from "@/components/about/About";
import { ProjectSettingsProvider } from "@/components/project/ProjectSettings";
import { PRESETS } from "@/components/projects/presets";

import styles from "./about-page.module.scss";

// Purple, the color the title's white exclusion blend makes of the page's
// background (`about-page.module.scss`), so the links match the title:
// exclusion with white inverts each channel, which turns the hue by 180°
// and keeps 50% saturation and lightness.
const color = "hsl(270deg 50% 50%)";

/**
 * A place to work out the about section, on a solid background, with room
 * to scroll it into and out of view. It moves with the first projects
 * preset, as the homepage's does by default.
 */
export default function AboutExperiment() {
  return (
    <main className={styles.page}>
      <ProjectSettingsProvider snapshot={PRESETS[0]}>
        <About color={color} />
      </ProjectSettingsProvider>
    </main>
  );
}
