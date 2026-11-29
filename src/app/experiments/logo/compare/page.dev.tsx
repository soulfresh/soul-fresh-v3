import { Compare } from "./Compare";
import styles from "./compare.module.scss";

export default function CompareExperiment() {
  return (
    <main className={styles.compare}>
      <a href="/experiments/logo">&larr; Logo</a>
      <p className={styles.intro}>
        Each saved logo rendered as HTML text with the webfont, with its
        outline shapes from <code>logos.json</code> drawn on top in pink. The
        readout under each row compares the browser&rsquo;s measurements to the
        outline layout; a drift of 0.0px means the shapes match the text
        exactly.
      </p>
      <Compare />
    </main>
  );
}
