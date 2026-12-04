import type React from "react";

import { layoutStyle } from "./headerLayout";
import type { HeaderSettings } from "./settings";

import styles from "./header.module.scss";

/**
 * The page's banner: the small logo, fixed in the top-left corner, as the
 * link home. Without JavaScript the CSS shows it once the page scrolls past
 * the logo switch, as the large logo hides. Render it outside <main>, so
 * it's the page's banner landmark.
 */
export function CornerHeader({
  settings,
  href,
  enhanced,
  inlineLayout = true,
  inert,
  inCorner,
  logoRef,
  children,
}: {
  settings: HeaderSettings;
  /** The home link, pointing at the page it's on, so it's the current page. */
  href: string;
  /** The large logo moves into the corner instead of the CSS swapping. */
  enhanced?: boolean;
  /** See `Header`'s. */
  inlineLayout?: boolean;
  inert?: boolean;
  /**
   * The large logo has arrived, so this logo shows in its place and the
   * large one stops drawing.
   */
  inCorner?: boolean;
  /** The logo's box, which the large logo moves to. */
  logoRef?: React.Ref<HTMLSpanElement>;
  /** The logo: every saved logo (`LogoChoice`). */
  children: React.ReactNode;
}) {
  return (
    <header
      className={styles.header}
      style={inlineLayout ? layoutStyle(settings) : undefined}
      data-enhanced={enhanced || undefined}
      data-in-corner={inCorner || undefined}
      inert={inert}
    >
      <a
        className={styles.headerLink}
        href={href}
        aria-current="page"
        aria-label="Soul Fresh"
      >
        <span ref={logoRef} className={styles.headerLogo}>
          {children}
        </span>
      </a>
    </header>
  );
}
