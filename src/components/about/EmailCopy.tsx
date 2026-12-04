"use client";

import React from "react";

import type { EmailOutline } from "./emailLayout";

import styles from "./about.module.scss";

// Layout units per em, as `layoutEmail` lays it out.
const EM = 100;
// How long "Copied" shows for, and how long it takes to fade out (see
// `.copied`), after which it's emptied, so the next copy announces it again.
const SHOWN_MS = 2000;
const FADE_MS = 400;

/**
 * An email address drawn as letter outlines (`layoutEmail`), as a button
 * that copies it. The address isn't text anywhere in the page or its
 * JavaScript: it's put together from `user` and `domain` only when clicked,
 * so scrapers can't read it. Without JavaScript the outline still shows the
 * address; only the copying needs it.
 *
 * Clicking copies the address and shows "Copied" above the button, which
 * screen readers announce. Where the clipboard can't be written, it opens
 * the address in the mail app instead.
 */
export function EmailCopy({
  user,
  domain,
  outline,
}: {
  user: string;
  domain: string;
  outline: EmailOutline;
}) {
  const [shown, setShown] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearTimers = () => timers.current.forEach(clearTimeout);
  React.useEffect(() => clearTimers, []);

  const copy = async () => {
    const address = `${user}@${domain}`;
    try {
      await navigator.clipboard.writeText(address);
    } catch {
      window.location.href = `mailto:${address}`;
      return;
    }
    clearTimers();
    setMessage("Copied");
    setShown(true);
    timers.current = [
      setTimeout(() => setShown(false), SHOWN_MS),
      setTimeout(() => setMessage(""), SHOWN_MS + FADE_MS),
    ];
  };

  const { d, x, y, width, height } = outline;
  return (
    <span className={styles.email}>
      <button
        type="button"
        className={styles.copy}
        aria-label="Copy email address"
        onClick={copy}
      >
        <svg
          viewBox={`${x} ${y} ${width} ${height}`}
          aria-hidden="true"
          style={{
            width: `${width / EM}em`,
            aspectRatio: `${width} / ${height}`,
          }}
        >
          <path d={d} />
        </svg>
      </button>
      {/* Always rendered, so screen readers are listening when it fills. */}
      <span
        role="status"
        className={styles.copied}
        data-shown={shown || undefined}
      >
        {message}
      </span>
    </span>
  );
}
