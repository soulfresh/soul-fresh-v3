import { hueOffset } from "@/components/header/headerLayout";
import { HUES } from "@/components/header/hues";

/**
 * The attributes the homepage's `RandomChoiceScript` sets on the element
 * around the page: the header preset's index, and the background's hue
 * offset, which `ProjectColors` reads too.
 */
export const PRESET_ATTRIBUTE = "data-header-preset";
export const HUE_ATTRIBUTE = "data-hue-offset";

/**
 * The attribute on the same element naming the brightness preset the page
 * is coloured with (`BrightnessStyles`): one of `THEMES`, chosen with the
 * `ThemeSwitch`, remembered under `BRIGHTNESS_STORAGE_KEY` and set before
 * paint by the `StoredChoiceScript`; `DEFAULT_THEME` without JavaScript.
 */
export const BRIGHTNESS_ATTRIBUTE = "data-brightness";
export const BRIGHTNESS_STORAGE_KEY = "brightness";
export const THEMES = ["Dark", "Default", "Light"] as const;
export type Theme = (typeof THEMES)[number];
export const DEFAULT_THEME: Theme = "Default";

/**
 * The saved starting hues, each once, as offsets of the background's hues.
 * The first is the one shown without JavaScript. With none saved, the
 * gradient isn't turned.
 */
const offsets = [...new Set(HUES.map((hue) => hueOffset(hue.startHue)))];
export const HUE_OFFSETS = offsets.length > 0 ? offsets : [0];
