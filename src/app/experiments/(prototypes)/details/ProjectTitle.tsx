import { calSans400, layoutText } from "@/fonts";

import { toPathData } from "../stretch/stretch";

import styles from "./details.module.scss";

const FONT = calSans400;
// Layout units per em. Paths are rounded to 0.01 units, so this keeps the
// outlines precise.
const EM = 100;
// The box runs from the cap height to the descender, so every title is the
// same height and the stretch has the same room whatever the letters.
// Font data is y down, so the descender is below the baseline already.
const TOP = (FONT.capHeight / FONT.unitsPerEm) * EM;
const BOTTOM = (FONT.descender / FONT.unitsPerEm) * EM;

/**
 * A project's name as a heading, drawn as Cal Sans letter paths so the
 * stretch animation can move them. The SVG is sized in ems, so it scales
 * with the font size the heading sets, and shrinks to fit a narrower
 * container. The name is in the heading as hidden text, so assistive
 * tech, search and translation read it as text.
 */
export function ProjectTitle({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const laid = layoutText(FONT, name, { size: EM });
  const { glyphs } = laid;
  const width = Math.round(laid.width * 100) / 100;
  const height = TOP + BOTTOM;

  return (
    <h2 className={className ? `${styles.title} ${className}` : styles.title}>
      <span className={styles.visuallyHidden}>{name}</span>
      <svg
        viewBox={`0 ${-TOP} ${width} ${height}`}
        aria-hidden="true"
        style={{ width: `${width / EM}em`, aspectRatio: `${width} / ${height}` }}
      >
        {glyphs.map((glyph, i) => (
          <path key={i} data-char={glyph.char} d={toPathData(glyph.shape)} />
        ))}
      </svg>
    </h2>
  );
}
