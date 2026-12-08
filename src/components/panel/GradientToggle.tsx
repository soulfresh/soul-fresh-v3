"use client";

import React from "react";

import { GRADIENT_OFF_ATTRIBUTE } from "@/components/background-gradient";

import styles from "./panel.module.scss";
import { setUrlParam, useUrlParam } from "./urlParam";

/** The query parameter that, set to "off", hides the gradient. */
const GRADIENT_PARAM = "gradient";

/**
 * A checkbox that shows or hides a page's `BackgroundGradient`, and the
 * window's `PageBackground` with it, leaving white behind the drawings,
 * by `GRADIENT_OFF_ATTRIBUTE` on the document's root. Off lives in the
 * URL's `?gradient=off` so a reload keeps it.
 */
export function GradientToggle() {
  const shown = useUrlParam(GRADIENT_PARAM) !== "off";

  React.useEffect(() => {
    if (shown) return;
    const root = document.documentElement;
    root.setAttribute(GRADIENT_OFF_ATTRIBUTE, "");
    return () => {
      root.removeAttribute(GRADIENT_OFF_ATTRIBUTE);
    };
  }, [shown]);

  return (
    <label className={styles.checkbox}>
      <input
        type="checkbox"
        checked={shown}
        onChange={(e) =>
          setUrlParam(GRADIENT_PARAM, e.target.checked ? null : "off")
        }
      />
      Gradient
    </label>
  );
}
