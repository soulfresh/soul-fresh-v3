// A build error if a client component imports this, which would put the
// glyph data in the browser's JavaScript.
import "server-only";

import { logos } from "@/logos";

import { LogoMark } from "../(prototypes)/header/LogoMark";
import { PRESETS } from "../(prototypes)/header/presets";

import styles from "./homepage.module.scss";

/**
 * The large logo, one of the saved logos chosen at random on each load.
 * Every logo is in the HTML, hidden, and an inline script sets the heading's
 * `data-logo` to a random one before the browser draws the page, so the
 * first paint already shows it. Without JavaScript the attribute is never
 * set and the first header preset's logo shows instead.
 *
 * A server component, so the glyph data stays out of the browser's
 * JavaScript: it's only in the HTML.
 */
export function HomepageLogo() {
  const ids = logos.logos.map((logo) => logo.id);
  // A preset whose logo is no longer saved falls back to the first logo.
  const fallback = ids.includes(PRESETS[0]?.logo) ? PRESETS[0].logo : ids[0];

  return (
    <>
      <style>{choiceStyles(ids, fallback)}</style>
      {/* The script sets `data-logo` on this heading before React
          hydrates it, so React would otherwise report the mismatch. */}
      <h1 className={styles.logo} suppressHydrationWarning>
        <script>{pickScript(ids)}</script>
        {logos.logos.map((logo) => (
          <span key={logo.id} className={styles.logoChoice} data-logo-id={logo.id}>
            <LogoMark logo={logo} title="Soul Fresh" />
          </span>
        ))}
      </h1>
    </>
  );
}

/**
 * Shows the chosen logo, or the fallback before any is chosen. Attribute
 * selectors, so they outrank `.logoChoice`'s `display: none`.
 */
function choiceStyles(ids: string[], fallback: string) {
  return [
    `:not([data-logo]) > [data-logo-id="${fallback}"] { display: block; }`,
    ...ids.map(
      (id) => `[data-logo="${id}"] > [data-logo-id="${id}"] { display: block; }`,
    ),
  ].join("\n");
}

/**
 * Runs as the browser reads it, inside the heading, so `parentElement` is
 * the heading and none of the logos have been drawn yet. In development it
 * leaves the fallback showing while the panel's No JS is on (`?js=off`, see
 * `NoJsToggle`), as the page would look without JavaScript.
 */
function pickScript(ids: string[]) {
  const noJs =
    process.env.NODE_ENV === "development"
      ? `if (new URLSearchParams(location.search).get("js") === "off") return;`
      : "";
  return `(() => {
  ${noJs}
  const ids = ${JSON.stringify(ids)};
  document.currentScript.parentElement.dataset.logo =
    ids[Math.floor(Math.random() * ids.length)];
})();`;
}
