import type { Project } from "@/app/data";

/**
 * Where the project videos are hosted; the data lists their filenames.
 * `NEXT_PUBLIC_VIDEO_ROOT` overrides it, which Next inlines at build time, so
 * local encodes can be tried out from `public/local-videos` (see the README).
 */
const VIDEO_ROOT =
  process.env.NEXT_PUBLIC_VIDEO_ROOT ||
  "https://storage.googleapis.com/soul-fresh-com-videos/v2";

export interface VideoSource {
  src: string;
  /** MIME type, e.g. `video/webm`. */
  type: string;
}

/**
 * The video files for a project, in the data's order of preference, with
 * types from their extensions: the large (unscaled) ones, or the small
 * encodes for phones.
 */
export function videoSources(
  project: Project,
  size: "large" | "small" = "large",
): VideoSource[] {
  return (project.preview?.src?.[size] ?? []).map((file) => ({
    src: `${VIDEO_ROOT}/${encodeURIComponent(file)}`,
    type: `video/${file.split(".").pop()}`,
  }));
}

/** The project's poster frame, or undefined when the data has none. */
export function posterFrame(project: Project): string | undefined {
  const meta = project.preview?.meta;
  if (typeof meta !== "object" || meta === null || !("img" in meta)) return;
  return typeof meta.img === "string"
    ? `/poster-frames/${encodeURIComponent(meta.img)}`
    : undefined;
}
