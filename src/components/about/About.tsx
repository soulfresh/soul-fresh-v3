import type { CSSProperties } from "react";

import { data } from "@/app/data";

import { layoutAboutTitle } from "@/components/header/calSansLayout";
import { presetSettings } from "@/components/header/headerLayout";
import { PRESETS } from "@/components/header/presets";
import type { TaglineSettings } from "@/components/header/taglineMotion";

import { AboutMotion } from "./AboutMotion";
import { AboutTitle } from "./AboutTitle";
import { EmailCopy } from "./EmailCopy";
import { layoutEmail } from "./emailLayout";
import { YearsSince } from "./YearsSince";

import styles from "./about.module.scss";

const TITLE = "Hi";

// The intro's white, which the title rises from behind. The section is on
// a page once, so the ids are unique.
const INTRO_ID = "about-intro";
// The section, for what watches it (`AboutMotion`).
const SECTION_ID = "about-section";

// Layout units per em, as `layoutAboutTitle` lays the title out.
const EM = 100;

// The email address's domain; `data.about.contact` is its user.
const DOMAIN = "soul-fresh.com";

// The year Marc started developing, for the years of experience.
const START_YEAR = 2002;

// The about section's lists, in the order the current homepage shows them.
const LISTS = [
  { label: "Languages", items: data.about.languages },
  { label: "Frameworks", items: data.about.frameworks },
  { label: "Technologies", items: data.about.technologies },
  { label: "AI & LLMs", items: data.about.ai },
  { label: "Practices", items: data.about.practices },
];

// The blocks of text, each fading on its own (see `AboutMotion`): the
// intro, which the title also rises by, the rest of the bio and the
// links; and the lists, which wipe open too.
const BLOCK_IDS = {
  intro: "about-intro-block",
  bio: "about-bio-block",
  list: (label: string) => `about-${label.toLowerCase()}-block`,
  social: "about-social-block",
};
const BLOCKS = [BLOCK_IDS.intro, BLOCK_IDS.bio, BLOCK_IDS.social];
const LIST_BLOCKS = LISTS.map(({ label }) => BLOCK_IDS.list(label));

export interface AboutProps {
  /**
   * Any CSS color for the title, the "Hello," and the links: the inverse
   * of the gradient behind the section, which the title's blend shows
   * without one. Without it the title is white and blended, and the links
   * the text's color.
   */
  color?: string;
  /** The title's rise. Defaults to the first header preset's tagline motion. */
  motion?: TaglineSettings;
  className?: string;
}

/**
 * The about section's description and links, as the current homepage shows
 * them (`components/experience/Experience.jsx`), without its "Me" title,
 * under a "Hi" title that rises like the tagline (see `AboutTitle`):
 * the introduction, the
 * bio (written here, not in `data.ts`), the skill lists, beside the bio on
 * wide screens, links to GitHub and LinkedIn and the email
 * address, drawn so scrapers can't read it, which copies when clicked.
 * Behind it all, fixed to the window, a big, faint, tilted "Hello," in the
 * links' color, which zooms up and fades in as the section scrolls into
 * view. The icons are
 * inline SVG, so it needs no icon font. Server rendered, apart from the
 * title's rise and the years of experience, which count to the year the
 * page was built and, once hydrated, to the current year (`YearsSince`).
 *
 * Each block of text fades in and out on its own by its place on screen,
 * as the project details do (see `AboutMotion`), so the section must be
 * inside a `ProjectSettingsProvider`; the title rises once the intro is
 * fully in view. The lists sit beside the title, bio and links on wide
 * screens.
 */
export function About({
  color,
  motion = presetSettings(PRESETS[0]).tagline,
  className,
}: AboutProps) {
  const { contact, github, linkedin } = data.about;
  const title = layoutAboutTitle(TITLE);

  return (
    <div
      id={SECTION_ID}
      className={className ? `${styles.about} ${className}` : styles.about}
      style={
        {
          // The title's height in its own ems, so the lists beside the
          // column can start below it, level with the bio.
          "--title-ems": (title.top + title.bottom) / EM,
          ...(color && { "--about-color": color }),
        } as CSSProperties
      }
      data-colored={color ? true : undefined}
    >
      <AboutMotion
        scopeId={SECTION_ID}
        blockIds={BLOCKS}
        listIds={LIST_BLOCKS}
      />
      {/* Decoration in the background, so hidden from assistive tech. */}
      <p className={styles.hello} aria-hidden="true">
        Hello,
      </p>
      {/* On each block, the attribute marks what `DetailsFade` measures. */}
      <div className={styles.column}>
        <AboutTitle
          title={TITLE}
          layout={title}
          behindId={INTRO_ID}
          watchId={BLOCK_IDS.intro}
          motion={motion}
        />
        <div className={styles.bio}>
          <p id={BLOCK_IDS.intro} className={`${styles.intro} ${styles.fade}`}>
            <span id={INTRO_ID} className={styles.highlight} data-scroll-spring>
              I&apos;m Marc. I&apos;m a software engineer and creative
              technologist with over{" "}
              <YearsSince
                since={START_YEAR}
                builtIn={new Date().getFullYear()}
              />{" "}
              years of experience working at the intersection of software
              development, design, and product strategy.
            </span>
          </p>
          <p id={BLOCK_IDS.bio} className={styles.fade}>
            <span className={styles.highlight} data-scroll-spring>
              I&apos;ve worked across web, mobile, and desktop applications,
              from full-stack development to real-time graphics/audio and
              embedded systems. With my product management and UX design
              experience, I enjoy being involved in the entire product
              development process, from figuring out what to build to designing,
              implementing and releasing it.
            </span>
          </p>
          {/*<p>
          <span className={styles.highlight}>
            I enjoy building products that delight users. I thrive in
            collaborative and creative environments. I believe customer research
            is essential to understanding what to build, prototyping helps turn
            good ideas into great products, and metrics should guide how we
            measure success. I enjoy leading projects from concept through
            launch, bringing together design, engineering, and product thinking
            to create something that works beautifully.
          </span>
        </p>*/}
        </div>
        <p id={BLOCK_IDS.social} className={`${styles.social} ${styles.fade}`}>
          <span className={styles.icons} data-scroll-spring>
            {github && (
              <a href={github} target="_blank" rel="noopener noreferrer">
                <GitHubIcon />
                <span className={styles.visuallyHidden}>
                  GitHub (opens in a new tab)
                </span>
              </a>
            )}
            {linkedin && (
              <a href={linkedin} target="_blank" rel="noopener noreferrer">
                <LinkedInIcon />
                <span className={styles.visuallyHidden}>
                  LinkedIn (opens in a new tab)
                </span>
              </a>
            )}
          </span>
          <EmailCopy
            user={contact}
            domain={DOMAIN}
            outline={layoutEmail(`${contact}@${DOMAIN}`)}
          />
        </p>
      </div>
      <div className={styles.lists}>
        {LISTS.map(({ label, items }) => (
          <p key={label} id={BLOCK_IDS.list(label)} className={styles.fade}>
            <span className={styles.highlight} data-scroll-spring>
              <strong>{label}:</strong> {items.join(", ")}
            </span>
          </p>
        ))}
      </div>
    </div>
  );
}

// The marks from Simple Icons (CC0), drawn in the link's color.
function GitHubIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}
