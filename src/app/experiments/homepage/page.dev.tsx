import {
  BackgroundGradient,
  PageBackground,
} from "@/components/background-gradient";
import { visibleProjects } from "@/app/projects";

import { About } from "../(prototypes)/about/About";
import { layoutTagline } from "../(prototypes)/header/calSansLayout";
import { Header } from "../(prototypes)/header/Header";
import { hueOffset, presetSettings } from "../(prototypes)/header/headerLayout";
import {
  DEFAULT_LOGO,
  LogoChoice,
  LogoSprite,
  RandomLogoScript,
} from "../(prototypes)/header/LogoChoice";
import { PRESETS } from "../(prototypes)/header/presets";
import { ProjectSettingsProvider } from "../(prototypes)/project/ProjectSettings";
import { ProjectList } from "../(prototypes)/projects/ProjectList";
import { PRESETS as PROJECTS_PRESETS } from "../(prototypes)/projects/presets";
import headerStyles from "../(prototypes)/header/header.module.scss";

import { HomepageDrawing } from "./HomepageDrawing";
import { HomepageSettings } from "./HomepageSettings";
import { ProjectColors } from "./ProjectColors";
import "./homepage.scss";
import styles from "./homepage.module.scss";

// Next replaces NODE_ENV with a literal at build time, so the production
// build drops the settings panel and its code.
const showSettings = process.env.NODE_ENV === "development";

// The new homepage, built here until it replaces `src/app/page.tsx`. The
// header is laid out by the first header preset, and the projects move with
// the first projects preset.
export default function Homepage() {
  const settings = presetSettings(PRESETS[0]);
  const hues = hueOffset(settings);
  // The gradient ends on its first hue, so the about section, at the
  // bottom, sits on about that color. Its title's white exclusion blend
  // turns that hue by 180°, so the links match the title there.
  const aboutColor = `hsl(${(settings.startHue + 180) % 360}deg 50% 50%)`;

  return (
    // `data-logo` names the logo every LogoChoice in the page shows. The
    // script changes it before React hydrates this element.
    // `data-hue-offset` is the gradient's, for `ProjectColors`.
    <div
      data-logo={DEFAULT_LOGO}
      data-hue-offset={hues}
      suppressHydrationWarning
    >
      <RandomLogoScript />
      <PageBackground count={visibleProjects.length} hueOffset={hues} />
      <LogoSprite />
      <Header
        settings={settings}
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
              hueOffset={hues}
            />
            <HomepageDrawing hueOffset={hues} />
            <ProjectColors count={visibleProjects.length} />
          </>
        }
      >
        <ProjectSettingsProvider snapshot={PROJECTS_PRESETS[0]}>
          <ProjectList />
        </ProjectSettingsProvider>
        <div className={styles.about}>
          <About color={aboutColor} />
        </div>
      </Header>
      {showSettings && <HomepageSettings />}
    </div>
  );
}
