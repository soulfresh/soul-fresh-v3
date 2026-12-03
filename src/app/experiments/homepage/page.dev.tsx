import { BackgroundGradient } from "@/components/background-gradient";
import { visibleProjects } from "@/app/projects";

import { CornerHeader } from "../(prototypes)/header/CornerHeader";
import {
  hueOffset,
  layoutProps,
  presetSettings,
} from "../(prototypes)/header/headerLayout";
import {
  DEFAULT_LOGO,
  LogoChoice,
  LogoSprite,
  RandomLogoScript,
} from "../(prototypes)/header/LogoChoice";
import { PRESETS } from "../(prototypes)/header/presets";
import { Tagline } from "../(prototypes)/header/Tagline";
import headerStyles from "../(prototypes)/header/header.module.scss";

import { HomepageDrawing } from "./HomepageDrawing";
import { HomepageSettings } from "./HomepageSettings";
import "./homepage.scss";

// Next replaces NODE_ENV with a literal at build time, so the production
// build drops the settings panel and its code.
const showSettings = process.env.NODE_ENV === "development";

// The new homepage, built here until it replaces `src/app/page.tsx`. Laid
// out by the first header preset.
export default function Homepage() {
  const settings = presetSettings(PRESETS[0]);
  const hues = hueOffset(settings);

  return (
    // `data-logo` names the logo every LogoChoice in the page shows. The
    // script changes it before React hydrates this element.
    <div data-logo={DEFAULT_LOGO} suppressHydrationWarning>
      <RandomLogoScript />
      <LogoSprite />
      <CornerHeader settings={settings} href="/experiments/homepage">
        <LogoChoice />
      </CornerHeader>
      <main className={headerStyles.page} {...layoutProps(settings).page}>
        <BackgroundGradient count={visibleProjects.length} hueOffset={hues} />
        <HomepageDrawing hueOffset={hues} />
        <section className={headerStyles.hero}>
          <h1 className={headerStyles.heroTitle}>
            <LogoChoice className={headerStyles.heroLogo} title="Soul Fresh" />
          </h1>
          <Tagline
            settings={settings.tagline}
            enhanced={false}
            className={headerStyles.tagline}
          />
        </section>
      </main>
      {showSettings && <HomepageSettings />}
    </div>
  );
}
