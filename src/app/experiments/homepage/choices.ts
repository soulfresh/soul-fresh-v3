import { hueOffset } from "../(prototypes)/header/headerLayout";
import { HUES } from "../(prototypes)/header/hues";

/**
 * The attributes the homepage's `RandomChoiceScript` sets on the element
 * around the page: the header preset's index, and the background's hue
 * offset, which `ProjectColors` reads too.
 */
export const PRESET_ATTRIBUTE = "data-header-preset";
export const HUE_ATTRIBUTE = "data-hue-offset";

/**
 * The saved starting hues, each once, as offsets of the background's hues.
 * The first is the one shown without JavaScript. With none saved, the
 * gradient isn't turned.
 */
const offsets = [...new Set(HUES.map((hue) => hueOffset(hue.startHue)))];
export const HUE_OFFSETS = offsets.length > 0 ? offsets : [0];
