// A build error if a client component imports this, which would put the
// glyph data in the browser's JavaScript.
import "server-only";

import { logos, placeLogo } from "@/logos";

import { logoViewBox, spriteId, Word } from "./LogoWord";
import { PRESETS } from "./presets";

import styles from "./logo-choice.module.scss";

const ids = logos.logos.map((logo) => logo.id);

/**
 * The logo the page shows without JavaScript: the first preset's, or the
 * first saved logo if that one is no longer saved.
 */
export const DEFAULT_LOGO = ids.includes(PRESETS[0]?.logo)
  ? PRESETS[0].logo
  : ids[0];

/**
 * Every saved logo's letters, drawn once in a hidden SVG for each
 * `LogoChoice` to show, along with the styles that pick which one. Render
 * it once per page, before any `LogoChoice`, so the letters are there when
 * the logo is first drawn. Drawn on the server, so the glyph data is only in
 * the HTML.
 */
export function LogoSprite() {
  return (
    <svg className={styles.sprite} aria-hidden>
      {/* React moves this into the <head>. */}
      <style href="logo-choice" precedence="default">
        {choiceStyles()}
      </style>
      {/* Groups rather than symbols, which would clip the letters above the
          baseline, at negative y. */}
      <defs>
        {logos.logos.map((logo) => {
          const placed = placeLogo(logo);
          const { x1, y1, x2, y2 } = logo.bounds;
          return (
            // Its bounds, for `readLogo`.
            <g
              key={logo.id}
              id={spriteId(logo.id)}
              data-bounds={[x1, y1, x2, y2].join(" ")}
            >
              <Word name="soul" glyphs={placed.soul} />
              <Word name="fresh" glyphs={placed.fresh} />
            </g>
          );
        })}
      </defs>
    </svg>
  );
}

/**
 * Every saved logo, from `LogoSprite`, all hidden but the one named by the
 * `data-logo` attribute of an element around it. That element is the
 * caller's: a client component can set the attribute from its state, or
 * `RandomLogoScript` can set it before the page is drawn. Each logo is an
 * SVG fitted to its letters, which the caller's CSS sizes.
 */
export function LogoChoice({
  className,
  title,
}: {
  className?: string;
  /** Names the logo for assistive tech; without one it's hidden. */
  title?: string;
}) {
  return (
    <span
      className={className ? `${styles.choices} ${className}` : styles.choices}
    >
      {logos.logos.map((logo) => (
        <span key={logo.id} className={styles.choice} data-logo-id={logo.id}>
          <svg
            viewBox={logoViewBox(logo.bounds)}
            role={title ? "img" : undefined}
            aria-label={title}
            aria-hidden={title ? undefined : true}
          >
            <use href={`#${spriteId(logo.id)}`} />
          </svg>
        </span>
      ))}
    </span>
  );
}

/**
 * Sets its parent's `data-logo` to a random saved logo as the browser reads
 * it, before any logo after it is drawn, so the first paint shows that one.
 * React sees the changed attribute while hydrating, so give the parent
 * `suppressHydrationWarning`. In development it does nothing while the
 * panel's No JS is on (`?js=off`, see `NoJsToggle`), as the page would look
 * without JavaScript.
 */
export function RandomLogoScript() {
  const noJs =
    process.env.NODE_ENV === "development"
      ? `if (new URLSearchParams(location.search).get("js") === "off") return;`
      : "";
  return (
    <script>{`(() => {
  ${noJs}
  const ids = ${JSON.stringify(ids)};
  document.currentScript.parentElement.dataset.logo =
    ids[Math.floor(Math.random() * ids.length)];
})();`}</script>
  );
}

/**
 * Shows the logo `data-logo` names. Attribute selectors, so they outrank
 * `.choice`'s `display: none`.
 */
function choiceStyles() {
  return ids
    .map(
      (id) => `[data-logo="${id}"] [data-logo-id="${id}"] { display: block; }`,
    )
    .join("\n");
}
