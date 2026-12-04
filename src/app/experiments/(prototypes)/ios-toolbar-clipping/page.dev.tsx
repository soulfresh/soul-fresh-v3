import { EdgeProbe } from "./EdgeProbe";
import { ToolbarDrawing } from "./ToolbarDrawing";
import styles from "./ios-toolbar-clipping.module.scss";

// Enough rows to scroll through several windows.
const ROWS = 60;

/**
 * Why Safari on iOS (27) stopped drawing the homepage behind its toolbar
 * once the background drawing or the header's moving logo was on. A tall
 * page of numbered, striped rows, so it's easy to see whether they show
 * through the toolbar, over the background drawing, as the homepage has it.
 * `?drawing=off` leaves the drawing out, `?gap=` stops it that many px short
 * of the window's top and bottom, and `?probe=` adds a test layer (see
 * `EdgeProbe`).
 *
 * What it found: a fixed layer with anything visible in it, spanning the
 * window's width at its top or bottom edge, makes Safari stop the page at
 * that edge, short of the notch or the toolbar, as if the layer were a bar
 * of the page's own. A transparent layer, or a small one in a corner,
 * doesn't. Sticky positioning, `lvh` heights and reaching past the edges
 * don't help; stopping 5px short of the top and bottom does (4px is enough
 * at the bottom, not at the top). Hence `$window-layer-gap`.
 */
export default function IosToolbarClippingExperiment() {
  return (
    <>
      <ToolbarDrawing />
      <main className={styles.rows}>
        {Array.from({ length: ROWS }, (_, i) => (
          <p key={i}>Row {i + 1}</p>
        ))}
      </main>
      <EdgeProbe />
    </>
  );
}
