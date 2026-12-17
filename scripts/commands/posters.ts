import path from "node:path";

import { Command } from "commander";

import { color } from "../color";
import {
  buildPosters,
  OUTPUT_DIR,
  POSTER_QUALITY,
  POSTER_WIDTH,
  type PosterResult,
  SOURCE_DIR,
} from "../posters";

export const posters = new Command("posters")
  .description(
    `Build the poster-frame JPEGs in ${OUTPUT_DIR} from the screenshots in ${SOURCE_DIR} ` +
      `(${POSTER_WIDTH}px wide, quality ${POSTER_QUALITY}); start and build run this too`,
  )
  .option("--force", "rebuild posters that already exist")
  .action(async (options: { force?: boolean }) => {
    report(await buildPosters({ force: options.force ?? false }));
  });

/**
 * Print one line per poster built, or a single line when nothing needed
 * doing, so `start` and `build` stay quiet in the common case.
 */
export function report(results: PosterResult[]) {
  const built = results.filter((result) => result.status === "built");
  if (built.length === 0) {
    console.log(color("dim", `Posters: all ${results.length} exist`));
    return;
  }
  console.log(color("bold", "Posters"));
  for (const { output, size } of built) {
    const detail = size
      ? color("dim", ` (${size.width} x ${size.height}, ${Math.round(size.bytes / 1024)} KB)`)
      : "";
    console.log(`  ${color("green", "built")}  ${path.basename(output)}${detail}`);
  }
}
