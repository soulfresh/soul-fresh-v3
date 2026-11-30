import { visibleProjects } from "@/app/projects";
import { BackgroundGradient } from "@/components/background-gradient";

import { IntroPrototype } from "./IntroPrototype";
import styles from "./intro.module.scss";

export default function IntroExperiment() {
  return (
    <div className={styles.page}>
      <BackgroundGradient count={visibleProjects.length} />
      <main className={styles.intro}>
        <a href="/experiments">&larr; Experiments</a>
        <IntroPrototype />
      </main>
    </div>
  );
}
