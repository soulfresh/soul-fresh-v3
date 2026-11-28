import { readFile } from "node:fs/promises";

import type { SavedCombo } from "../../src/app/experiments/logo/savedCombo";
import { layoutText } from "../../src/fonts/layout";
import type { Bounds, FontData } from "../../src/fonts/types";
import type { Logo, LogoFont, LogosData, LogoWord } from "../../src/logos/types";
import { formatShapes } from "./build";
import { fontKey, fontLabel, glyphDataPath } from "./files";
import type { FontConfig } from "./types";

const SOUL = "Soul";
const FRESH = "Fresh";

/**
 * Lay out every saved logo from the built glyph data. Glyph outlines are
 * stored once per font, and each logo refers to them by font key and
 * character.
 */
export async function buildLogos(combos: Required<SavedCombo>[]): Promise<LogosData> {
  const fonts: Record<string, LogoFont> = {};
  const cache = new Map<string, FontData>();

  // Load a font's JSON once and record the characters a word needs from it.
  const use = async (config: FontConfig, text: string) => {
    const key = fontKey(config);
    let data = cache.get(key);
    if (!data) {
      data = JSON.parse(await readFile(glyphDataPath(config), "utf8")) as FontData;
      cache.set(key, data);
      fonts[key] = {
        family: data.family,
        weight: data.weight,
        italic: data.italic,
        unitsPerEm: data.unitsPerEm,
        capHeight: data.capHeight,
        glyphs: {},
      };
    }
    for (const char of text) {
      if (!data.glyphs[char]) {
        throw new Error(`${fontLabel(config)} has no glyph for "${char}"`);
      }
      fonts[key].glyphs[char] = data.glyphs[char].shape;
    }
    return { key, data };
  };

  const logos: Logo[] = [];
  for (const combo of combos) {
    const soul = await use(
      { family: combo.soul, weight: combo.soulWeight, italic: combo.soulItalic },
      SOUL,
    );
    const fresh = await use(
      { family: combo.fresh, weight: combo.freshWeight, italic: combo.freshItalic },
      FRESH,
    );

    const soulLaid = layoutText(soul.data, SOUL, { size: combo.soulSize });
    const freshLaid = layoutText(fresh.data, FRESH, { size: combo.freshSize });
    // Same rule as the experiment's stage: "Fresh" follows "Soul" by the
    // gap, on the shared baseline, then shifts down by the offset.
    const freshX = soulLaid.width + combo.gap;
    const freshY = combo.offset;

    const soulWord: LogoWord = {
      fontKey: soul.key,
      size: combo.soulSize,
      glyphs: soulLaid.glyphs.map(({ char, x }) => ({ char, x: round(x), y: 0 })),
    };
    const freshWord: LogoWord = {
      fontKey: fresh.key,
      size: combo.freshSize,
      glyphs: freshLaid.glyphs.map(({ char, x }) => ({
        char,
        x: round(x + freshX),
        y: round(freshY),
      })),
    };

    logos.push({
      id: combo.id,
      bounds: roundBounds(
        union(wordBounds(soul.data, soulWord), wordBounds(fresh.data, freshWord)),
      ),
      words: { soul: soulWord, fresh: freshWord },
    });
  }

  // Stable key order so the file only changes when the logos do.
  for (const font of Object.values(fonts)) {
    font.glyphs = Object.fromEntries(Object.entries(font.glyphs).sort());
  }
  const data = { fonts: Object.fromEntries(Object.entries(fonts).sort()), logos };
  checkLogos(data, combos);
  return data;
}

/** Throw unless the logos match the combos and every glyph they use exists. */
function checkLogos(data: LogosData, combos: Required<SavedCombo>[]) {
  const ids = data.logos.map((l) => l.id);
  if (JSON.stringify(ids) !== JSON.stringify(combos.map((c) => c.id))) {
    throw new Error("logos.json ids do not match the saved combos");
  }
  for (const { id, words } of data.logos) {
    for (const word of [words.soul, words.fresh]) {
      const font = data.fonts[word.fontKey];
      if (!font) throw new Error(`Logo ${id} uses unknown font ${word.fontKey}`);
      for (const { char } of word.glyphs) {
        if (!font.glyphs[char]) {
          throw new Error(`Logo ${id}: ${word.fontKey} has no glyph "${char}"`);
        }
      }
    }
  }
}

/** Extent of a word's ink in CSS px. */
function wordBounds(font: FontData, word: LogoWord): Bounds {
  const scale = word.size / font.unitsPerEm;
  const boxes = word.glyphs.flatMap(({ char, x, y }) => {
    const b = font.glyphs[char].bounds;
    return b
      ? [{ x1: b.x1 * scale + x, y1: b.y1 * scale + y, x2: b.x2 * scale + x, y2: b.y2 * scale + y }]
      : [];
  });
  return boxes.reduce(union);
}

function union(a: Bounds, b: Bounds): Bounds {
  return {
    x1: Math.min(a.x1, b.x1),
    y1: Math.min(a.y1, b.y1),
    x2: Math.max(a.x2, b.x2),
    y2: Math.max(a.y2, b.y2),
  };
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}

function roundBounds({ x1, y1, x2, y2 }: Bounds): Bounds {
  return { x1: round(x1), y1: round(y1), x2: round(x2), y2: round(y2) };
}

export function formatLogos(data: LogosData): string {
  return formatShapes(data);
}
