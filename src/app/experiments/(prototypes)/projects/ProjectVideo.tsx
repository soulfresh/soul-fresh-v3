import type { RevealSettings } from "../reveal/settings";
import type { RevealItem } from "../reveal/RevealPrototype";

import styles from "./projects.module.scss";

interface Props {
  item: RevealItem;
  settings: RevealSettings;
}

/**
 * A project video at rest: fully revealed, as large as it fits up to its
 * natural size, with its shadow falling straight across from the light at
 * the left of the viewport, as it does once the video is centred in the
 * window.
 */
export function ProjectVideo({ item, settings }: Props) {
  const { width, height, sources, poster, name } = item;
  return (
    <div
      className={styles.video}
      style={
        {
          "--width": `${width}px`,
          "--aspect": width / height,
          "--shadow-distance": `${settings.shadowDistance}px`,
          "--shadow-opacity": settings.shadowOpacity,
        } as React.CSSProperties
      }
    >
      <div className={styles.shadow} aria-hidden />
      <video
        width={width}
        height={height}
        poster={poster}
        aria-label={name}
        muted
        loop
        playsInline
        preload="metadata"
      >
        {sources.map((source) => (
          <source key={source.src} src={source.src} type={source.type} />
        ))}
      </video>
    </div>
  );
}
