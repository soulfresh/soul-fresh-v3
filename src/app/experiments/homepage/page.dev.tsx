import { BackgroundGradient } from "@/components/background-gradient";
import { visibleProjects } from "@/app/projects";

import "./homepage.scss";
import styles from "./homepage.module.scss";

// The new homepage, built here until it replaces `src/app/page.tsx`.
export default function Homepage() {
  return (
    <div className={styles.page}>
      <BackgroundGradient count={visibleProjects.length} />
      <main className={styles.content} />
    </div>
  );
}
