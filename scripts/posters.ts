import { existsSync } from "node:fs";
import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";

/**
 * The project poster frames: full-size screenshots in `assets/poster-frames`
 * become the JPEGs the videos show before they play, in
 * `public/poster-frames` under the same name (`Name.png` -> `Name.jpg`), which
 * is what `data.ts` refers to. Next copies `public/` into the build as is,
 * so the resizing happens here.
 *
 * The JPEGs are committed; `start` and `build` only make the ones that are
 * missing, so a new screenshot works straight away and the check costs
 * nothing once everything exists.
 */

export const SOURCE_DIR = "assets/poster-frames";
export const OUTPUT_DIR = "public/poster-frames";

/** Matches the large video encodes, so the poster is as sharp as the video. */
export const POSTER_WIDTH = 1440;
export const POSTER_QUALITY = 80;

const SOURCE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".tif", ".tiff"]);

export interface PosterResult {
  source: string;
  output: string;
  status: "built" | "skipped";
  /** The output's size, when built. */
  size?: { width: number; height: number; bytes: number };
}

/** Every image in the source folder, sorted. */
export async function posterSources(): Promise<string[]> {
  const entries = await readdir(SOURCE_DIR, { withFileTypes: true });
  return entries
    .filter(
      (entry) =>
        entry.isFile() &&
        !entry.name.startsWith(".") &&
        SOURCE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()),
    )
    .map((entry) => path.join(SOURCE_DIR, entry.name))
    .sort();
}

/** Where a source's JPEG goes. */
export function posterOutput(source: string): string {
  const stem = path.basename(source, path.extname(source));
  return path.join(OUTPUT_DIR, `${stem}.jpg`);
}

/**
 * Build the poster for one source unless it exists: scaled down to
 * `POSTER_WIDTH` (never up), as a progressive JPEG.
 */
export async function buildPoster(
  source: string,
  { force = false } = {},
): Promise<PosterResult> {
  const output = posterOutput(source);
  if (!force && existsSync(output)) return { source, output, status: "skipped" };

  await mkdir(path.dirname(output), { recursive: true });
  const info = await sharp(source)
    .rotate() // honour EXIF orientation
    .resize({ width: POSTER_WIDTH, withoutEnlargement: true })
    .flatten({ background: "#ffffff" }) // JPEG has no alpha
    .jpeg({ quality: POSTER_QUALITY, progressive: true, mozjpeg: true })
    .toFile(output);
  return {
    source,
    output,
    status: "built",
    size: { width: info.width, height: info.height, bytes: info.size },
  };
}

/** Build every missing poster (or all of them with `force`). */
export async function buildPosters({ force = false } = {}) {
  const results: PosterResult[] = [];
  for (const source of await posterSources()) {
    results.push(await buildPoster(source, { force }));
  }
  return results;
}
