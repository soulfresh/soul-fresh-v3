"use client";

import React from "react";

import { visibleProjects } from "@/app/projects";
import { BackgroundGradient } from "@/components/background-gradient";
import { logos, type Logo } from "@/logos";

import { Panel } from "../../Panel";
import panelStyles from "../../panel.module.scss";

import { HeroLogo } from "./HeroLogo";
import { LogoMark } from "./LogoMark";

import styles from "./home.module.scss";

/**
 * The page around a saved logo: the small logo in the fixed header and the
 * large one in the hero, with the tagline under it. The server renders the
 * first saved logo; the settings panel switches between them.
 */
export function Home({ tagline }: { tagline: React.ReactNode }) {
  const [index, setIndex] = React.useState(0);
  const logo = logos.logos[index];
  const count = logos.logos.length;
  const step = (by: number) => setIndex((i) => (i + by + count) % count);

  return (
    <>
      {/* Outside <main>, so it's the page's banner landmark. */}
      <header className={styles.header}>
        {/* The home link, here pointing at this page as "/" will on the
            homepage, so it says it's the current page. */}
        <a
          className={styles.headerLink}
          href="/experiments/home"
          aria-current="page"
          aria-label="Soul Fresh"
        >
          <LogoMark logo={logo} className={styles.headerLogo} />
        </a>
      </header>
      <main className={styles.home}>
        <BackgroundGradient count={visibleProjects.length} />
        <section className={styles.hero}>
          <HeroLogo
            logo={logo}
            className={styles.heroTitle}
            svgClassName={styles.heroLogo}
          />
          {tagline}
        </section>
      </main>

      <Panel>
        <label className={panelStyles.field}>
          Logo
          <select
            value={index}
            onChange={(e) => setIndex(Number(e.target.value))}
          >
            {logos.logos.map((l, i) => (
              <option key={l.id} value={i}>
                {i + 1}. {logoName(l)}
              </option>
            ))}
          </select>
        </label>
        <div className={styles.logoButtons}>
          <button type="button" onClick={() => step(-1)}>
            Previous
          </button>
          <button type="button" onClick={() => step(1)}>
            Next
          </button>
        </div>
      </Panel>
    </>
  );
}

/** The fonts a logo's two words are set in, e.g. "Offside + Cal Sans". */
function logoName(logo: Logo) {
  const family = (key: string) => logos.fonts[key]?.family ?? key;
  const { soul, fresh } = logo.words;
  return soul.fontKey === fresh.fontKey
    ? family(soul.fontKey)
    : `${family(soul.fontKey)} + ${family(fresh.fontKey)}`;
}
