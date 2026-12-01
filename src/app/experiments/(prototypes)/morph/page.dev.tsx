import { MorphPrototype } from "./MorphPrototype";
import styles from "./morph.module.scss";

export default function MorphExperiment() {
  return (
    <main className={styles.morph}>
      <MorphPrototype />
    </main>
  );
}
