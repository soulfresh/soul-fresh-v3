import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";

import { Command } from "commander";

import fontConfigs from "../../fonts.config";
import type { SavedCombo } from "../../src/app/experiments/logo/savedCombo";
import { color } from "../color";
import { buildFont, formatFontData } from "../fonts/build";
import { buildCatalog, fetchFamiliesCsv, formatCatalog } from "../fonts/catalog";
import { fetchFont } from "../fonts/fetch";
import {
  catalogPath,
  fontLabel,
  glyphDataPath,
  logosPath,
  writeFileAtomic,
} from "../fonts/files";
import { buildLogos, formatLogos } from "../fonts/logos";
import { readSavedCombos, savedFontConfigs } from "../fonts/saved";
import type { FontConfig } from "../fonts/types";

export const fonts = new Command("fonts")
  .description("Fetch fonts from Google Fonts, build glyph data and the font catalog")
  .argument(
    "[families...]",
    "only these families (default: every font in fonts.config.ts and saved.json)",
  )
  .option("--force", "rebuild glyph data even if it exists")
  .option(
    "--refetch",
    "re-download fonts and the font catalog even if they exist (implies --force)",
  )
  .action(
    async (
      families: string[],
      options: { force?: boolean; refetch?: boolean },
    ) => {
      const refetch = options.refetch ?? false;
      const force = (options.force ?? false) || refetch;
      const combos = await readSavedCombos();
      for (const config of await selectFonts(families, combos)) {
        console.log(color("bold", fontLabel(config)));

        const fetched = await fetchFont(config, { refetch });
        step("font", fetched.font === "fetched" ? done("fetched") : skipped());
        step(
          "licence",
          fetched.license === "fetched"
            ? done("fetched")
            : fetched.license === "skipped"
              ? skipped()
              : color("yellow", "missing (not found in google/fonts)"),
        );

        const output = glyphDataPath(config);
        if (force || !existsSync(output)) {
          const data = await buildFont(config);
          await mkdir(path.dirname(output), { recursive: true });
          await writeFileAtomic(output, formatFontData(data));
          step(
            "glyphs",
            done("built") +
              color(
                "dim",
                ` (${Object.keys(data.glyphs).length} glyphs, ` +
                  `${Object.keys(data.kerning).length} kerning pairs, ` +
                  `${data.missing.length} missing)`,
              ),
          );
        } else {
          step("glyphs", skipped());
        }
      }

      // The catalog is family-independent, so only build it on a full run.
      // Rebuilding means re-downloading the CSV, hence --refetch not --force.
      if (families.length === 0) {
        console.log(color("bold", "Font catalog"));
        if (refetch || !existsSync(catalogPath)) {
          const catalog = buildCatalog(await fetchFamiliesCsv());
          await mkdir(path.dirname(catalogPath), { recursive: true });
          await writeFileAtomic(catalogPath, formatCatalog(catalog));
          step(
            "catalog",
            done("built") +
              color(
                "dim",
                ` (${catalog.fonts.length} fonts, ` +
                  `${catalog.feelings.length} feelings)`,
              ),
          );
        } else {
          step("catalog", skipped());
        }

        // Always rebuilt: it is cheap and depends on saved.json and every font.
        console.log(color("bold", "Logos"));
        const logos = await buildLogos(combos);
        await mkdir(path.dirname(logosPath), { recursive: true });
        await writeFileAtomic(logosPath, formatLogos(logos));
        step(
          "logos",
          done("built") +
            color(
              "dim",
              ` (${logos.logos.length} logos, ${Object.keys(logos.fonts).length} fonts)`,
            ),
        );
      }
    },
  );

/** One indented, aligned line per step, e.g. "  font     fetched". */
function step(name: string, outcome: string) {
  console.log(`  ${name.padEnd(9)}${outcome}`);
}

function done(text: string) {
  return color("green", text);
}

function skipped() {
  return color("dim", "skipped (exists)");
}

/** Configured fonts plus those the saved logos use, or just the named families. */
async function selectFonts(
  families: string[],
  combos: Required<SavedCombo>[],
): Promise<FontConfig[]> {
  const all: FontConfig[] = [...fontConfigs];
  const seen = new Set(all.map(configKey));
  for (const config of savedFontConfigs(combos)) {
    if (!seen.has(configKey(config))) {
      seen.add(configKey(config));
      all.push(config);
    }
  }

  if (families.length === 0) return all;
  return families.flatMap((name) => {
    const matches = all.filter(
      (font) => font.family.toLowerCase() === name.toLowerCase(),
    );
    if (matches.length === 0) {
      const known = [...new Set(all.map((font) => font.family))].sort();
      throw new Error(
        `"${name}" is not in fonts.config.ts or saved.json. Known: ${known.join(", ")}`,
      );
    }
    return matches;
  });
}

function configKey({ family, weight, italic }: FontConfig) {
  return `${family}|${weight}|${italic ?? false}`;
}
