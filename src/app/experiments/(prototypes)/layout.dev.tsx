import styles from "./prototypes.module.scss";

/** Shared page setup for the prototypes: the back link in the same corner on
 * every one. The body margin is removed globally in `src/app/globals.scss`. */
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
