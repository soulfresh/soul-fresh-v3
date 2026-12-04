"use client";

import React from "react";

import styles from "./panel.module.scss";

interface Props {
  /** Header text. */
  title?: string;
  /** 30rem instead of 16rem, for side-by-side controls. */
  wide?: boolean;
  /**
   * Hides the panel while this element scrolls up into the space the
   * expanded panel occupies, and shows it again when it leaves.
   */
  avoid?: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}

/**
 * The dev-only settings panel the experiments and the homepage use, fixed
 * to the top right. A header button
 * collapses it to just the header (the children stay mounted, hidden by CSS,
 * so their state survives). It is hidden below the shared breakpoint
 * (see panel.module.scss) and, with `avoid`, while that element overlaps it.
 */
export function Panel({ title = "Controls", wide, avoid, children }: Props) {
  const panelRef = React.useRef<HTMLFormElement>(null);
  const [collapsed, setCollapsed] = React.useState(false);
  const [hidden, setHidden] = React.useState(false);
  // The bottom edge of the expanded panel, in viewport px. Measured only
  // while the panel is shown and expanded, so hiding or collapsing it
  // (which ends the overlap) doesn't immediately bring it back.
  const expandedBottom = React.useRef(0);

  React.useEffect(() => {
    if (!avoid) return;
    const check = () => {
      const panel = panelRef.current;
      const other = avoid.current;
      if (!panel) return;
      // Not while the breakpoint hides the panel (offsetHeight is 0 and the
      // measurement would store a bogus 0).
      if (!hidden && !collapsed && panel.offsetHeight > 0) {
        expandedBottom.current =
          panel.getBoundingClientRect().top + panel.offsetHeight;
      }
      setHidden(
        other ? other.getBoundingClientRect().top < expandedBottom.current : false,
      );
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    // Any layout change — the avoided element mounting after a fetch, cards
    // being added — shows up as the body changing size.
    const observer = new ResizeObserver(check);
    observer.observe(document.body);
    return () => {
      window.removeEventListener("scroll", check);
      observer.disconnect();
    };
  }, [avoid, collapsed, hidden]);

  const className = [
    styles.panel,
    wide && styles.wide,
    collapsed && styles.collapsed,
    hidden && styles.hidden,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <form
      ref={panelRef}
      className={className}
      onSubmit={(e) => e.preventDefault()}
    >
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={!collapsed}
        onClick={() => setCollapsed((c) => !c)}
      >
        <span>{title}</span>
        <span aria-hidden="true">{collapsed ? "▸" : "▾"}</span>
      </button>
      {children}
    </form>
  );
}
