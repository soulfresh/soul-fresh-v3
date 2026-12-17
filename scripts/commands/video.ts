import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

import { Command, InvalidArgumentError } from "commander";

import { color } from "../color";
import { run } from "../run";

/**
 * Encode the project videos (`.mov` screen captures) into the `.mp4` and
 * `.webm` the site plays. The settings favour small files that keep UI text
 * legible when the video is displayed smaller than it is encoded, e.g. a
 * 1440px-wide encode shown at 960px.
 *
 * Each source gets a large encode, played on most screens, and a small one
 * for phones (see `VideoPlayback`). Sources vary in size (newer captures are
 * 1920 x 1440, older ones smaller), so the widths are caps: a source narrower
 * than a width is encoded at its own width, never upscaled, and the aspect
 * ratio is always kept. When both caps land on the same width the small
 * encode is skipped, as it would duplicate the large one.
 *
 * Output names carry the encoded width and quality so several encodes of one
 * source can sit side by side: `Name-1440-crf30.mp4`, `Name-640-crf37.webm`.
 */

const DEFAULT_WIDTH = 1440;
const DEFAULT_SMALL_WIDTH = 640;
const DEFAULT_QUALITY = 30;
const INPUT_EXTENSION = ".mov";

interface Options {
  in: string[];
  inDir?: string;
  outDir?: string;
  width: number;
  smallWidth: number;
  quality: number;
  webmQuality?: number;
  force?: boolean;
}

export const video = new Command("video")
  .description("Encode .mov videos into the .mp4 and .webm the site plays")
  .option(
    "--in <file>",
    "a video to encode (repeatable)",
    (file: string, files: string[]) => [...files, file],
    [] as string[],
  )
  .option("--in-dir <dir>", `encode every ${INPUT_EXTENSION} file in a folder`)
  .option(
    "--out-dir <dir>",
    "where to write the outputs (default: next to each input)",
  )
  .option(
    "--width <px>",
    "maximum width of the large encode; narrower sources keep their own width, and the aspect ratio is kept",
    positiveInteger,
    DEFAULT_WIDTH,
  )
  .option(
    "--small-width <px>",
    "maximum width of the small encode, for phones",
    positiveInteger,
    DEFAULT_SMALL_WIDTH,
  )
  .option(
    "--quality <crf>",
    "H.264 CRF: lower is better quality and larger (0-51)",
    positiveInteger,
    DEFAULT_QUALITY,
  )
  .option(
    "--webm-quality <crf>",
    "VP9 CRF (0-63); default scales --quality to VP9's range, which is approximate",
    positiveInteger,
  )
  .option("--force", "re-encode even if the output exists")
  .action(async (options: Options) => {
    const inputs = await selectInputs(options);
    const webmQuality = options.webmQuality ?? vp9Quality(options.quality);

    for (const input of inputs) {
      console.log(color("bold", path.basename(input)));
      const source = await sourceWidth(input);
      const outDir = options.outDir ?? path.dirname(input);
      await mkdir(outDir, { recursive: true });
      const stem = path.basename(input, path.extname(input));

      const large = outputWidth(source, options.width);
      const small = outputWidth(source, options.smallWidth);
      const widths = small < large ? [large, small] : [large];
      for (const width of widths) {
        const name = (quality: number, extension: string) =>
          path.join(outDir, `${stem}-${width}-crf${quality}${extension}`);
        await encode(
          `mp4 ${width}`,
          input,
          name(options.quality, ".mp4"),
          mp4Args(width, options.quality),
          options.force ?? false,
        );
        await encode(
          `webm ${width}`,
          input,
          name(webmQuality, ".webm"),
          webmArgs(width, webmQuality),
          options.force ?? false,
        );
      }
      if (widths.length === 1) {
        step("small", color("dim", `skipped (source is only ${source}px wide)`));
      }
    }
  });

/** The `--in` files plus the folder's videos, in a stable order. */
async function selectInputs(options: Options): Promise<string[]> {
  const inputs = [...options.in];
  for (const file of inputs) {
    if (!existsSync(file)) throw new Error(`Input not found: ${file}`);
  }
  if (options.inDir) {
    const entries = await readdir(options.inDir, { withFileTypes: true });
    const videos = entries
      .filter(
        (entry) =>
          entry.isFile() &&
          entry.name.toLowerCase().endsWith(INPUT_EXTENSION) &&
          !entry.name.startsWith("."),
      )
      .map((entry) => path.join(options.inDir!, entry.name))
      .sort();
    if (videos.length === 0) {
      throw new Error(`No ${INPUT_EXTENSION} files in ${options.inDir}`);
    }
    inputs.push(...videos);
  }
  if (inputs.length === 0) {
    throw new Error("Nothing to encode: pass --in <file> and/or --in-dir <dir>");
  }
  return inputs;
}

/** The width of a video's first video stream, from ffprobe. */
async function sourceWidth(input: string): Promise<number> {
  const { stdout } = await promisify(execFile)("ffprobe", [
    "-v",
    "error",
    "-select_streams",
    "v:0",
    "-show_entries",
    "stream=width",
    "-of",
    "csv=p=0",
    input,
  ]);
  // Some files (e.g. with a timecode track) make ffprobe print the stream
  // section more than once, so read just the first line.
  const width = Number(stdout.trim().split("\n")[0]);
  if (!Number.isInteger(width) || width <= 0) {
    throw new Error(`Could not read the video width of ${input}`);
  }
  return width;
}

/**
 * The width to encode at: the requested width, or the source's if that is
 * narrower (never upscale). yuv420p needs even dimensions.
 */
function outputWidth(source: number, requested: number) {
  const width = Math.min(source, requested);
  return width - (width % 2);
}

/**
 * Run ffmpeg for one output unless it already exists. Errors and the progress
 * line are the only ffmpeg output shown.
 */
async function encode(
  label: string,
  input: string,
  output: string,
  codecArgs: string[],
  force: boolean,
) {
  if (!force && existsSync(output)) {
    step(label, color("dim", "skipped (exists)"));
    return;
  }
  const code = await run("ffmpeg", [
    "-hide_banner",
    "-loglevel",
    "error",
    "-stats",
    "-y",
    "-i",
    input,
    ...codecArgs,
    output,
  ]);
  if (code !== 0) throw new Error(`ffmpeg failed (exit ${code}) for ${output}`);
  step(label, color("green", path.basename(output)));
}

/** Arguments shared by both encodes: scaling and stream selection. */
function commonArgs(width: number) {
  return [
    // Lanczos keeps text crisp when downscaling; -2 keeps the height even.
    "-vf",
    `scale=${width}:-2:flags=lanczos`,
    // Keep the audio when the source has some; `?` makes the stream optional.
    "-map",
    "0:v:0",
    "-map",
    "0:a:0?",
    "-g",
    "60",
    "-pix_fmt",
    "yuv420p",
  ];
}

function mp4Args(width: number, quality: number) {
  return [
    ...commonArgs(width),
    "-c:v",
    "libx264",
    "-preset",
    "veryslow",
    "-crf",
    String(quality),
    "-profile:v",
    "high",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    // Metadata first, so playback can start before the download finishes.
    "-movflags",
    "+faststart",
    // Final Cut exports carry a timecode, which the muxer would otherwise
    // write as a (useless to browsers) tmcd track.
    "-write_tmcd",
    "0",
  ];
}

function webmArgs(width: number, quality: number) {
  return [
    ...commonArgs(width),
    "-c:v",
    "libvpx-vp9",
    // -b:v 0 with -crf is VP9's constant-quality mode, like x264's CRF.
    "-b:v",
    "0",
    "-crf",
    String(quality),
    "-deadline",
    "good",
    "-cpu-used",
    "1",
    "-row-mt",
    "1",
    "-c:a",
    "libopus",
    "-b:a",
    "96k",
  ];
}

/**
 * The VP9 CRF roughly matching an H.264 CRF. The scales differ (0-51 vs 0-63)
 * and VP9 needs a number about 6-7 higher for similar quality; scaling by the
 * ranges gives that: 24 -> 30, 30 -> 37, 36 -> 44.
 */
function vp9Quality(h264Quality: number) {
  return Math.min(63, Math.round((h264Quality * 63) / 51));
}

function positiveInteger(value: string) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0) {
    throw new InvalidArgumentError("Expected a whole number.");
  }
  return number;
}

/** One indented, aligned line per output, e.g. "  mp4 1440   Name-1440-crf30.mp4". */
function step(name: string, outcome: string) {
  console.log(`  ${name.padEnd(11)}${outcome}`);
}
