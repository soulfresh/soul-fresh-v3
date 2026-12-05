"use client";

import React from "react";

import { Panel } from "@/components/panel/Panel";
import { type FontVariant, googleFontsUrl } from "@/fonts/googleFonts";

import {
  filterFonts,
  type FontFilter,
  NO_FILTER,
} from "./catalog";
import { ErrorToast } from "./ErrorToast";
import styles from "./logo.module.scss";
import { SavedCombos } from "./SavedCombos";
import { Slider } from "./Slider";
import { useFavorites } from "./useFavorites";
import {
  DEFAULT_SIZE,
  DEFAULT_WEIGHT,
  type SavedCombo,
  useSavedCombos,
  withDefaults,
} from "./useSavedCombos";
import { WordPicker } from "./WordPicker";

interface WordState {
  filter: FontFilter;
  font: string;
  /** Font size on the stage, in pixels. */
  size: number;
  /** Font weight; there is no control for it, only saved combos set it. */
  weight: number;
  italic: boolean;
}

// A picked font starts at the default style: the loaded weight may not exist.
const defaultStyle = { weight: DEFAULT_WEIGHT, italic: false };

const initialWord: WordState = {
  filter: NO_FILTER,
  font: filterFonts(NO_FILTER, [])[0],
  size: DEFAULT_SIZE,
  ...defaultStyle,
};

/**
 * "Soul" and "Fresh" with a feeling and font picker for each word, plus the
 * combinations saved so far.
 */
export function Wordmark() {
  const [soul, setSoul] = React.useState(initialWord);
  const [fresh, setFresh] = React.useState(initialWord);
  // Space between the words on the stage, in pixels.
  const [gap, setGap] = React.useState(0);
  // Vertical shift of "Fresh" from its baseline position, in pixels.
  const [offset, setOffset] = React.useState(0);
  const saved = useSavedCombos();
  const favs = useFavorites();
  const { favorites, toggle: toggleFavorite } = favs;
  const savedRef = React.useRef<HTMLElement>(null);

  // The saved cards render in their own fonts and weights, so load those too.
  const fonts: FontVariant[] = [
    { family: soul.font, weight: soul.weight, italic: soul.italic },
    { family: fresh.font, weight: fresh.weight, italic: fresh.italic },
    ...saved.combos.flatMap((item) => {
      const combo = withDefaults(item);
      return [
        {
          family: combo.soul,
          weight: combo.soulWeight,
          italic: combo.soulItalic,
        },
        {
          family: combo.fresh,
          weight: combo.freshWeight,
          italic: combo.freshItalic,
        },
      ];
    }),
  ];

  // No filter, so each font is guaranteed to be in its list.
  const load = (item: SavedCombo) => {
    const combo = withDefaults(item);
    setSoul({
      filter: NO_FILTER,
      font: combo.soul,
      size: combo.soulSize,
      weight: combo.soulWeight,
      italic: combo.soulItalic,
    });
    setFresh({
      filter: NO_FILTER,
      font: combo.fresh,
      size: combo.freshSize,
      weight: combo.freshWeight,
      italic: combo.freshItalic,
    });
    setGap(combo.gap);
    setOffset(combo.offset);
  };

  const save = () =>
    saved.add({
      soul: soul.font,
      fresh: fresh.font,
      soulSize: soul.size,
      freshSize: fresh.size,
      gap,
      offset,
      soulWeight: soul.weight,
      freshWeight: fresh.weight,
      soulItalic: soul.italic,
      freshItalic: fresh.italic,
    });

  // Swap filters along with fonts so each font stays in its word's list.
  const swap = () => {
    setSoul(fresh);
    setFresh(soul);
  };

  return (
    <>
      <link
        rel="stylesheet"
        href={googleFontsUrl(fonts)}
        precedence="default"
      />
      <section className={styles.stage}>
        <h1 className={styles.wordmark}>
          <span
            style={{
              fontFamily: `"${soul.font}"`,
              fontSize: soul.size,
              fontWeight: soul.weight,
              fontStyle: soul.italic ? "italic" : "normal",
            }}
          >
            Soul
          </span>
          {/* A margin rather than `gap` so the words can overlap. */}
          <span
            style={{
              fontFamily: `"${fresh.font}"`,
              fontSize: fresh.size,
              fontWeight: fresh.weight,
              fontStyle: fresh.italic ? "italic" : "normal",
              marginLeft: gap,
              position: "relative",
              top: offset,
            }}
          >
            Fresh
          </span>
        </h1>
      </section>
      <Panel wide avoid={savedRef}>
        <div className={styles.pickers}>
          <WordPicker
            word="Soul"
            filter={soul.filter}
            font={soul.font}
            size={soul.size}
            favorites={favorites}
            onFilterChange={(filter) => setSoul((s) => ({ ...s, filter }))}
            onFontChange={(font) =>
              setSoul((s) => ({ ...s, ...defaultStyle, font }))
            }
            onSizeChange={(size) => setSoul((s) => ({ ...s, size }))}
            onToggleFavorite={toggleFavorite}
          />
          <WordPicker
            word="Fresh"
            filter={fresh.filter}
            font={fresh.font}
            size={fresh.size}
            favorites={favorites}
            onFilterChange={(filter) => setFresh((s) => ({ ...s, filter }))}
            onFontChange={(font) =>
              setFresh((s) => ({ ...s, ...defaultStyle, font }))
            }
            onSizeChange={(size) => setFresh((s) => ({ ...s, size }))}
            onToggleFavorite={toggleFavorite}
          />
        </div>
        <Slider
          label="Gap"
          min={-100}
          max={200}
          value={gap}
          defaultValue={0}
          onChange={setGap}
        />
        <Slider
          label="Y offset"
          min={-100}
          max={100}
          value={offset}
          defaultValue={0}
          onChange={setOffset}
        />
        <div className={styles.actions}>
          <button type="button" className={styles.action} onClick={swap}>
            &#8645; Swap
          </button>
          <button
            type="button"
            className={styles.action}
            disabled={!saved.loaded}
            onClick={save}
          >
            + Save
          </button>
        </div>
      </Panel>
      <div className={styles.toasts}>
        <ErrorToast message={saved.error} onRetry={saved.retry} />
        <ErrorToast message={favs.error} onRetry={favs.retry} />
      </div>
      <SavedCombos
        ref={savedRef}
        combos={saved.combos}
        onLoad={load}
        onRemove={saved.remove}
      />
    </>
  );
}
