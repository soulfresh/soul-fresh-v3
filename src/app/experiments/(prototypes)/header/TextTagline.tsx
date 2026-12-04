"use client";

import React from "react";

import {
  catalog,
  FAVORITES,
  filterFonts,
  type FontFilter,
} from "../../logo/catalog";
import { googleFontsUrl } from "@/fonts/googleFonts";
import { useFavorites } from "../../logo/useFavorites";
import panelStyles from "@/components/panel/panel.module.scss";
import { PanelSection } from "@/components/panel/PanelSection";

import styles from "@/components/header/header.module.scss";

const WORDS = ["Quality,", "Creative", "Software."];

/** The font the tagline starts in, as its SVG version is drawn. */
export const DEFAULT_TAGLINE_FONT = "Cal Sans";

export const DEFAULT_TAGLINE_FILTER: FontFilter = {
  feeling: null,
  appearance: "Sans",
};

/**
 * "Quality, Creative Software." as plain text in any Google font, stacked
 * and centred, one line-height per line like the SVG tagline, so fonts can
 * be tried without building their outlines. The font's stylesheet renders on
 * the server, so the tagline is set in it without JavaScript.
 */
export function TextTagline({
  font,
  className,
}: {
  font: string;
  className?: string;
}) {
  return (
    <>
      <link
        rel="stylesheet"
        href={googleFontsUrl([font])}
        precedence="default"
      />
      <p className={className} style={{ fontFamily: `"${font}"` }}>
        {WORDS.map((word) => (
          <span key={word} className={styles.taglineText}>
            {word}{" "}
          </span>
        ))}
      </p>
    </>
  );
}

/**
 * The tagline's settings for the panel: whether to show the font tester and,
 * while it's shown, its font, from the Google Fonts catalog filtered by a
 * sans style or a feeling (including the logo experiment's favorites). The
 * star adds or removes the font from those favorites. `children` follow
 * them.
 */
export function TaglineControls({
  fontTester,
  onFontTesterChange,
  font,
  filter,
  onFontChange,
  onFilterChange,
  children,
}: {
  fontTester: boolean;
  onFontTesterChange: (fontTester: boolean) => void;
  font: string;
  filter: FontFilter;
  onFontChange: (font: string) => void;
  onFilterChange: (filter: FontFilter) => void;
  children?: React.ReactNode;
}) {
  const { favorites, error, toggle, retry } = useFavorites();
  const fonts = filterFonts(filter, favorites);
  // Keep the current font selectable when the filter leaves it out.
  const options = fonts.includes(font) ? fonts : [font, ...fonts];
  const favorited = favorites.includes(font);
  const fontId = React.useId();
  const selectRef = React.useRef<HTMLSelectElement>(null);

  // Hand focus back to the select so arrowing through fonts can continue.
  const toggleFavorite = () => {
    toggle(font);
    selectRef.current?.focus();
  };

  // Keep the font valid for the new filter.
  const changeFilter = (next: FontFilter) => {
    onFilterChange(next);
    const nextFonts = filterFonts(next, favorites);
    if (nextFonts.length > 0 && !nextFonts.includes(font)) {
      onFontChange(nextFonts[0]);
    }
  };

  // Up and down step straight to the previous or next option, wrapping
  // around, instead of opening the native picker (as macOS does).
  const onKeyDown = (e: React.KeyboardEvent<HTMLSelectElement>) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step || e.altKey || e.metaKey) return;
    e.preventDefault();
    const index = options.indexOf(font);
    onFontChange(options[(index + step + options.length) % options.length]);
  };

  return (
    <PanelSection title="Tagline" defaultOpen>
      <label className={panelStyles.checkbox}>
        <input
          type="checkbox"
          checked={fontTester}
          onChange={(e) => onFontTesterChange(e.target.checked)}
        />
        Font tester
      </label>
      {fontTester && (
        <>
          {/* Choosing in either filter clears the other. */}
          <label className={panelStyles.field}>
            Sans
            <select
              value={filter.appearance ?? ""}
              onChange={(e) =>
                changeFilter({
                  appearance: e.target.value || null,
                  feeling: e.target.value ? null : filter.feeling,
                })
              }
            >
              <option value="">All</option>
              <option value="Sans">Any sans</option>
              {catalog.appearances.Sans?.map((style) => (
                <option key={style} value={`Sans/${style}`}>
                  {style}
                </option>
              ))}
            </select>
          </label>
          <label className={panelStyles.field}>
            Feeling
            <select
              value={filter.feeling ?? ""}
              onChange={(e) =>
                changeFilter({
                  feeling: e.target.value || null,
                  appearance: e.target.value ? null : filter.appearance,
                })
              }
            >
              <option value="">Any</option>
              <option value={FAVORITES}>Favorites</option>
              {catalog.feelings.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
          <div className={panelStyles.field}>
            <label htmlFor={fontId}>Font</label>
            <div className={styles.fontRow}>
              <select
                id={fontId}
                ref={selectRef}
                value={font}
                onChange={(e) => onFontChange(e.target.value)}
                onKeyDown={onKeyDown}
              >
                {options.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={styles.star}
                aria-pressed={favorited}
                aria-label={favorited ? "Remove from favorites" : "Add to favorites"}
                onClick={toggleFavorite}
              >
                {favorited ? "★" : "☆"}
              </button>
            </div>
          </div>
          {error && (
            <p className={panelStyles.error}>
              {error}{" "}
              <button type="button" onClick={retry}>
                Retry
              </button>
            </p>
          )}
        </>
      )}
      {children}
    </PanelSection>
  );
}
