// Global, so it reaches the body. Loaded only on these pages, which the
// experiments index opens with full page loads, so it never reaches the
// homepage.
import "./prototypes.scss";
import styles from "./prototypes.module.scss";

/** Shared page setup for the prototypes: no body margin, so they run to the
 * window's edges, and the back link in the same corner on every one. */
export default function PrototypesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <a className={styles.back} href="/experiments">
        &larr; Experiments
      </a>
      {children}
    </>
  );
}
