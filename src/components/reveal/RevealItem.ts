import type { VideoSource } from "./videoSources";
import type { Size } from "./videoSize";

/** A project video the reveal shows: its natural size, sources and poster. */
export interface RevealItem extends Size {
  id: string;
  name: string;
  sources: VideoSource[];
  poster?: string;
}
