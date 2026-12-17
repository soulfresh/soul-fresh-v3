import type React from "react";

import { visibleProjects } from "@/app/projects";
import { About } from "@/components/about/About";
import { Contact } from "@/components/contact/Contact";
import { layoutNav, layoutTagline } from "@/components/header/calSansLayout";
import { layoutRules, presetSettings } from "@/components/header/headerLayout";
import {
  DEFAULT_LOGO,
  LOGO_IDS,
  LogoChoice,
  LogoSprite,
} from "@/components/header/LogoChoice";
import { PRESETS } from "@/components/header/presets";
import headerStyles from "@/components/header/header.module.scss";
import { AboutNav } from "@/components/homepage/AboutNav";
import { BrightnessStyles } from "@/components/homepage/BrightnessStyles";
import {
  BRIGHTNESS_ATTRIBUTE,
  BRIGHTNESS_STORAGE_KEY,
  DEFAULT_THEME,
  HUE_ATTRIBUTE,
  HUE_OFFSETS,
  PRESET_ATTRIBUTE,
  SYSTEM_THEME,
  THEMES,
} from "@/components/homepage/choices";
import { HomepageDrawing } from "@/components/homepage/HomepageDrawing";
import { HomepageHeader } from "@/components/homepage/HomepageHeader";
import { HomepageProjects } from "@/components/homepage/HomepageProjects";
import { HueStyles } from "@/components/homepage/HueStyles";
import { navWidth } from "@/components/homepage/navLayout";
import { NavCover } from "@/components/homepage/NavCover";
import { ProjectColors } from "@/components/homepage/ProjectColors";
import { RandomChoiceScript } from "@/components/homepage/RandomChoices";
import { ABOUT_ID } from "@/components/homepage/sections";
import { StoredChoiceScript } from "@/components/homepage/StoredChoiceScript";
import { ThemeSwitch } from "@/components/homepage/ThemeSwitch";
import styles from "@/components/homepage/homepage.module.scss";
import { ProjectList } from "@/components/projects/ProjectList";

// Next replaces NODE_ENV with a literal at build time, so the production
// build drops this branch, and with it the settings panel's code: a static
// import would ship the client module even though it never renders.
const showSettings = process.env.NODE_ENV === "development";
const HomepageSettings = showSettings
  ? (await import("@/components/homepage/HomepageSettings")).HomepageSettings
  : null;

// The homepage. Each load picks a saved logo, a header preset for the logo's
// and tagline's motion, and a starting hue for the background, at random;
// without JavaScript, the default logo, the first preset and the first hue.
// The theme is the one the visitor last chose with the switch, or the
// default; without JavaScript, Dark if the system prefers dark, else the
// default. The projects move with the first projects preset, or in
// development, the one the settings panel chooses.
export default function Home() {
  const presets = PRESETS.map(presetSettings);
  const nav = layoutNav();

  return (
    // The scripts set these attributes before React hydrates this element,
    // and the page's styles and components follow them: `data-logo` names
    // the logo every LogoChoice in the page shows, the preset attribute
    // the header's layout and motion, the hue offset the gradient's
    // colors, the drawings', and `ProjectColors`', and the brightness
    // attribute the theme (`BrightnessStyles`, `ThemeSwitch`), left as
    // `SYSTEM_THEME` only without JavaScript.
    <div
      className={styles.homepage}
      // How wide the corner nav's words are, for the theme switch beside them.
      style={{ "--nav-width": navWidth(nav) } as React.CSSProperties}
      data-logo={DEFAULT_LOGO}
      {...{
        [PRESET_ATTRIBUTE]: "0",
        [HUE_ATTRIBUTE]: String(HUE_OFFSETS[0]),
        [BRIGHTNESS_ATTRIBUTE]: SYSTEM_THEME,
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
      <StoredChoiceScript
        attribute={BRIGHTNESS_ATTRIBUTE}
        storageKey={BRIGHTNESS_STORAGE_KEY}
        values={THEMES}
        fallback={DEFAULT_THEME}
      />
      <style>{layoutRules(presets, PRESET_ATTRIBUTE)}</style>
      <HueStyles count={visibleProjects.length} />
      <BrightnessStyles />
      <LogoSprite />
      <AboutNav presets={presets} layout={nav} />
      <ThemeSwitch />
      <HomepageHeader
        presets={presets}
        href="/"
        restingLogo={
          <LogoChoice className={headerStyles.heroLogo} title="Soul Fresh" />
        }
        cornerLogo={<LogoChoice />}
        taglineLayout={layoutTagline()}
        background={
          <>
            <HomepageDrawing />
            <ProjectColors count={visibleProjects.length} />
            <NavCover />
          </>
        }
      >
        {/* The about section moves with the projects' reveal settings. */}
        <HomepageProjects>
          <div id={ABOUT_ID} className={styles.about}>
            <About color="var(--page-about-color)" />
          </div>
          <ProjectList />
          <Contact />
        </HomepageProjects>
      </HomepageHeader>
      {HomepageSettings && <HomepageSettings />}
    </div>
  );
}
