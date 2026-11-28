import { IntroPrototype } from "./IntroPrototype";
import styles from "./intro.module.scss";

export default function IntroExperiment() {
  return (
    <main className={styles.intro}>
      <a href="/experiments">&larr; Experiments</a>
      <IntroPrototype />
    </main>
  );
}
