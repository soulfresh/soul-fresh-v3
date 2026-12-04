import { BackgroundGradient } from "@/components/background-gradient";
import { visibleProjects } from "@/app/projects";

import { About } from "../(prototypes)/about/About";
import { layoutTagline } from "../(prototypes)/header/calSansLayout";
import { layoutRules, presetSettings } from "../(prototypes)/header/headerLayout";
import {
  DEFAULT_LOGO,
  LOGO_IDS,
  LogoChoice,
  LogoSprite,
} from "../(prototypes)/header/LogoChoice";
import { PRESETS } from "../(prototypes)/header/presets";
import { ProjectSettingsProvider } from "../(prototypes)/project/ProjectSettings";
import { ProjectList } from "../(prototypes)/projects/ProjectList";
import { PRESETS as PROJECTS_PRESETS } from "../(prototypes)/projects/presets";
import headerStyles from "../(prototypes)/header/header.module.scss";

import { HUE_ATTRIBUTE, HUE_OFFSETS, PRESET_ATTRIBUTE } from "./choices";
import { HomepageDrawing } from "./HomepageDrawing";
import { HomepageHeader } from "./HomepageHeader";
import { HomepageSettings } from "./HomepageSettings";
import { HueStyles } from "./HueStyles";
import { ProjectColors } from "./ProjectColors";
import { RandomChoiceScript } from "./RandomChoices";
import "./homepage.scss";
import styles from "./homepage.module.scss";

// Next replaces NODE_ENV with a literal at build time, so the production
// build drops the settings panel and its code.
const showSettings = process.env.NODE_ENV === "development";

// The new homepage, built here until it replaces `src/app/page.tsx`. Each
// load picks a saved logo, a header preset for the logo's and tagline's
// motion, and a starting hue for the background, at random; without
// JavaScript, the default logo, the first preset and the first hue. The
// projects move with the first projects preset.
export default function Homepage() {
  const presets = PRESETS.map(presetSettings);

  return (
    // The script sets these attributes before React hydrates this element,
    // and the page's styles and components follow them: `data-logo` names
    // the logo every LogoChoice in the page shows, the preset attribute
    // the header's layout and motion, and the hue offset the gradient's
    // colors, the drawings', and `ProjectColors`'.
    <div
      data-logo={DEFAULT_LOGO}
      {...{
        [PRESET_ATTRIBUTE]: "0",
        [HUE_ATTRIBUTE]: String(HUE_OFFSETS[0]),
      }}
      suppressHydrationWarning
    >
      <RandomChoiceScript
        choices={{
          "data-logo": LOGO_IDS,
          [PRESET_ATTRIBUTE]: presets.map((_, i) => String(i)),
          [HUE_ATTRIBUTE]: HUE_OFFSETS.map(String),
        }}
      />
      <style>{layoutRules(presets, PRESET_ATTRIBUTE)}</style>
      <HueStyles count={visibleProjects.length} />
      <LogoSprite />
      <HomepageHeader
        presets={presets}
        href="/experiments/homepage"
        restingLogo={
          <LogoChoice className={headerStyles.heroLogo} title="Soul Fresh" />
        }
        cornerLogo={<LogoChoice />}
        taglineLayout={layoutTagline()}
        background={
          <>
            <BackgroundGradient
              count={visibleProjects.length}
              style={{ background: "var(--page-gradient)" }}
            />
            <HomepageDrawing />
            <ProjectColors count={visibleProjects.length} />
          </>
        }
      >
        <ProjectSettingsProvider snapshot={PROJECTS_PRESETS[0]}>
          <ProjectList />
        </ProjectSettingsProvider>
        <div className={styles.about}>
          <About color="var(--page-about-color)" />
        </div>
      </HomepageHeader>
      {showSettings && <HomepageSettings />}
    </div>
  );
}
