import { projects } from "@/app/projects";

import { About } from "./About";

import styles from "./about-page.module.scss";

// The color the current homepage gives the about section's links: its
// project hue (`app/page.tsx`'s project colors), until the homepage picks
// one from where it sits in the gradient.
const index = projects.findIndex((p) => p.preview?.type === "experience");
const hue = ((360 / projects.length) * index + 90) % 360;
const color = `hsl(${hue}deg 50% 50%)`;

/**
 * A place to work out the about section, on a solid background, with room
 * to scroll it into and out of view.
 */
export default function AboutExperiment() {
  return (
    <main className={styles.page}>
      <About color={color} />
    </main>
  );
}
