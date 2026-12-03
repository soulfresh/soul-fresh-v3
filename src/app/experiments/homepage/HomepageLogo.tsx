import { LogoChoice } from "../(prototypes)/header/LogoChoice";

import styles from "./homepage.module.scss";

/**
 * The large logo: the one the page's `data-logo` names, which
 * `RandomLogoScript` chooses at random before the first paint.
 */
export function HomepageLogo() {
  return (
    <h1 className={styles.logo}>
      <LogoChoice title="Soul Fresh" />
    </h1>
  );
}
