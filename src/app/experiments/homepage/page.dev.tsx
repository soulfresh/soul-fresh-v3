import { BackgroundGradient } from "@/components/background-gradient";
import { visibleProjects } from "@/app/projects";

import {
  DEFAULT_LOGO,
  LogoSprite,
  RandomLogoScript,
} from "../(prototypes)/header/LogoChoice";

import { HomepageDrawing } from "./HomepageDrawing";
import { HomepageLogo } from "./HomepageLogo";
import { HomepageSettings } from "./HomepageSettings";
import "./homepage.scss";
import styles from "./homepage.module.scss";

// Next replaces NODE_ENV with a literal at build time, so the production
// build drops the settings panel and its code.
const showSettings = process.env.NODE_ENV === "development";

// The new homepage, built here until it replaces `src/app/page.tsx`.
export default function Homepage() {
  return (
    // `data-logo` names the logo every LogoChoice in the page shows. The
    // script changes it before React hydrates this element.
    <div
      className={styles.page}
      data-logo={DEFAULT_LOGO}
      suppressHydrationWarning
    >
      <RandomLogoScript />
      <LogoSprite />
      <BackgroundGradient count={visibleProjects.length} />
      <HomepageDrawing />
      <main className={styles.content}>
        <section className={styles.hero}>
          <HomepageLogo />
        </section>
      </main>
      {showSettings && <HomepageSettings />}
    </div>
  );
}
