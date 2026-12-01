import { calSans400, layoutText } from "@/fonts";

import { shapePoints, toPathData } from "../stretch/stretch";

import styles from "./home.module.scss";

const WORDS = ["Quality,", "Creative", "Software."];
// Layout units per em. Paths are rounded to 0.01 units, so this keeps the
// outlines precise.
const EM = 100;
/** Distance between baselines, as a multiple of the font size. */
const LINE_HEIGHT = 1;

/**
 * "Quality, Creative Software." stacked and centred, drawn as letter paths.
 * Each line is its own SVG sized in ems, so the tagline scales with the
 * font size its parent sets. The sentence is in the paragraph as hidden
 * text, so assistive tech, search and translation read it as text,
 * whatever the drawn lines are doing.
 */
export function Tagline({ className }: { className?: string }) {
  const lines = WORDS.map((word) => layoutText(calSans400, word, { size: EM }));
  // Every slot starts at the tops of the tallest letters.
  const ascent = -Math.min(
    ...lines.flatMap((line) =>
      line.glyphs.flatMap((g) => shapePoints(g.shape).map(([, y]) => y)),
    ),
  );
  const slot = LINE_HEIGHT * EM;

  return (
    <p className={className}>
      <span className={styles.visuallyHidden}>{WORDS.join(" ")}</span>
      {lines.map((line, i) => (
        <svg
          key={i}
          className={styles.taglineLine}
          viewBox={`0 ${-ascent} ${line.width} ${slot}`}
          data-word={WORDS[i]}
          aria-hidden="true"
          style={{ width: `${line.width / EM}em`, height: `${slot / EM}em` }}
        >
          {line.glyphs.map((glyph, j) => (
            <path key={j} data-char={glyph.char} d={toPathData(glyph.shape)} />
          ))}
        </svg>
      ))}
    </p>
  );
}
