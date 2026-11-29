import styles from "./logo.module.scss";
import { Wordmark } from "./Wordmark";

export default function LogoExperiment() {
  return (
    <main className={styles.logo}>
      <nav className={styles.nav}>
        <a href="/experiments">&larr; Experiments</a>
        <a href="/experiments/logo/compare">Compare outlines &rarr;</a>
      </nav>
      <Wordmark />
    </main>
  );
}
