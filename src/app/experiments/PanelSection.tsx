import React from "react";

import styles from "./panel.module.scss";

interface Props {
  title: string;
  /** Whether the section starts expanded. */
  defaultOpen?: boolean;
  children: React.ReactNode;
}

/** A collapsible group of settings inside a `Panel`. */
export function PanelSection({ title, defaultOpen, children }: Props) {
  return (
    <details className={styles.section} open={defaultOpen}>
      <summary>{title}</summary>
      <div className={styles.sectionBody}>{children}</div>
    </details>
  );
}
