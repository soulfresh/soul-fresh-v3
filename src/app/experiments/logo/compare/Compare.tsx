"use client";

import React from "react";

import { toPathData } from "@/app/experiments/(prototypes)/stretch/stretch";
import { type Logo, logos, placeLogo } from "@/logos";

import { type FontVariant, googleFontsUrl } from "../catalog";
import saved from "../saved.json";
import { type SavedCombo, withDefaults } from "../savedCombo";
import styles from "./compare.module.scss";

const combos = (saved as unknown as SavedCombo[]).map(withDefaults);

/** Each saved logo as HTML text with its outline shapes drawn on top. */
export function Compare() {
  const fonts: FontVariant[] = combos.flatMap((c) => [
    { family: c.soul, weight: c.soulWeight, italic: c.soulItalic },
    { family: c.fresh, weight: c.freshWeight, italic: c.freshItalic },
  ]);
  return (
    <>
      <link
        rel="stylesheet"
        href={googleFontsUrl(fonts)}
        precedence="default"
      />
      <ul className={styles.list}>
        {combos.map((combo) => {
          const logo = logos.logos.find((l) => l.id === combo.id);
          return logo ? (
            <Row key={combo.id} combo={combo} logo={logo} />
          ) : (
            <li key={combo.id} className={styles.row} data-id={combo.id}>
              <span className={styles.readout}>
                {combo.soul} + {combo.fresh} · missing from logos.json — run
                yarn cli fonts
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Row({
  combo,
  logo,
}: {
  combo: Required<SavedCombo>;
  logo: Logo;
}) {
  const soulRef = React.useRef<HTMLSpanElement>(null);
  const markRef = React.useRef<HTMLSpanElement>(null);
  const freshRef = React.useRef<HTMLSpanElement>(null);
  const freshMarkRef = React.useRef<HTMLSpanElement>(null);
  const rowRef = React.useRef<HTMLLIElement>(null);
  const [m, setM] = React.useState<{
    left: number;
    baseline: number;
    soulWidth: number;
    // Fresh's left edge from Soul's, and its baseline below Soul's.
    freshX: number;
    freshY: number;
  } | null>(null);

  // Measure after fonts load; re-measure when the webfont swaps in.
  React.useEffect(() => {
    const measure = () => {
      const row = rowRef.current!.getBoundingClientRect();
      const soul = soulRef.current!.getBoundingClientRect();
      const mark = markRef.current!.getBoundingClientRect();
      const fresh = freshRef.current!.getBoundingClientRect();
      const freshMark = freshMarkRef.current!.getBoundingClientRect();
      setM({
        left: soul.left - row.left,
        baseline: mark.top - row.top,
        soulWidth: soul.width,
        freshX: fresh.left - soul.left,
        freshY: freshMark.top - mark.top,
      });
    };
    measure();
    // The webfont can finish loading after the row is gone, when the refs
    // are null, so the late measurement is dropped on unmount.
    let mounted = true;
    document.fonts.ready.then(() => {
      if (mounted) measure();
    });
    return () => {
      mounted = false;
    };
  }, []);

  const placed = placeLogo(logo);
  // The outline's Soul advance, by construction of the logo layout.
  const outlineSoulWidth = logo.words.fresh.glyphs[0].x - combo.gap;
  const { bounds } = logo;

  return (
    <li ref={rowRef} className={styles.row} data-id={combo.id}>
      <span className={styles.wordmark}>
        <span
          ref={soulRef}
          style={{
            fontFamily: `"${combo.soul}"`,
            fontSize: combo.soulSize,
            fontWeight: combo.soulWeight,
            fontStyle: combo.soulItalic ? "italic" : "normal",
          }}
        >
          Soul
        </span>
        <span ref={markRef} className={styles.baseline} />
        <span
          ref={freshRef}
          style={{
            fontFamily: `"${combo.fresh}"`,
            fontSize: combo.freshSize,
            fontWeight: combo.freshWeight,
            fontStyle: combo.freshItalic ? "italic" : "normal",
            marginLeft: combo.gap,
            position: "relative",
            top: combo.offset,
          }}
        >
          Fresh
          <span ref={freshMarkRef} className={styles.baseline} />
        </span>
      </span>
      {m && (
        <svg
          className={styles.outline}
          style={{ left: m.left + bounds.x1, top: m.baseline + bounds.y1 }}
          width={bounds.x2 - bounds.x1}
          height={bounds.y2 - bounds.y1}
          viewBox={`${bounds.x1} ${bounds.y1} ${bounds.x2 - bounds.x1} ${bounds.y2 - bounds.y1}`}
        >
          {[...placed.soul, ...placed.fresh].map((g, i) => (
            <path key={i} d={toPathData(g.shape)} />
          ))}
        </svg>
      )}
      <span className={styles.readout}>
        {combo.soul} + {combo.fresh} · Soul advance html{" "}
        {m?.soulWidth.toFixed(1)}px / outline {outlineSoulWidth.toFixed(1)}px
        {m &&
          ` · drift ${(m.soulWidth - outlineSoulWidth).toFixed(1)}px` +
            ` · Fresh x drift ${(m.freshX - logo.words.fresh.glyphs[0].x).toFixed(1)}px` +
            ` · Fresh y drift ${(m.freshY - combo.offset).toFixed(1)}px`}
      </span>
    </li>
  );
}
