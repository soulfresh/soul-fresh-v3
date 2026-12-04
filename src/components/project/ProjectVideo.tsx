import type { RevealSettings } from "@/components/reveal/settings";
import type { RevealItem } from "../../app/experiments/(prototypes)/reveal/RevealPrototype";
import { restingShadow } from "@/components/reveal/revealMotion";

import styles from "./project.module.scss";

/**
 * The custom properties `styles.sized` sizes a video's box from, for
 * anything that should line up with it, such as a heading over it.
 */
export function videoSizeVars({ width, height }: RevealItem) {
  return {
    "--width": `${width}px`,
    "--aspect": width / height,
  } as React.CSSProperties;
}

interface Props {
  item: RevealItem;
  settings: RevealSettings;
  /** For anything that watches the video, such as a title rising over it. */
  id?: string;
}

/**
 * A project video at rest: fully revealed, as large as it fits up to its
 * natural size, with its shadow where the light casts it once the video is
 * centred in the window (see `restingShadow`). Built like the reveal prototype's `RevealVideo`, so `VideoMotion`
 * can morph, scale and shade it the same way through custom properties.
 */
export function ProjectVideo({ item, settings, id }: Props) {
  const { width, height, sources, poster, name } = item;
  return (
    <div
      id={id}
      className={`${styles.video} ${styles.sized}`}
      style={
        {
          ...videoSizeVars(item),
          "--shadow-rest": restingShadow(settings),
          "--shadow-opacity": settings.shadowOpacity,
        } as React.CSSProperties
      }
    >
      <div className={`${styles.scaler} ${styles.behind}`} aria-hidden>
        <div className={styles.shadow}>
          <div />
        </div>
      </div>
      <div className={`${styles.scaler} ${styles.front}`}>
        <div className={styles.clip}>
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
      </div>
    </div>
  );
}
