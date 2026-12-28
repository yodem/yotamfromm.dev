// Image palettes per mode and the cover format. The hex values live in web/scripts/images/palettes.json (copied from
// the root DESIGN.md v0), not here, because the token gate bans colour literals under src/. parsePalettes validates
// that file; the placeholder provider draws with the result, Codex and Gemini get the same values via the style guide.
import { z } from "zod";
import type { Mode } from "../schema";

const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/);
const Palette = z.object({
  paper: hex,
  surface: hex,
  ink: hex,
  accent: hex,
  accent2: hex,
  thread: hex,
  terminal: hex.optional(),
});
export type ImagePalette = z.infer<typeof Palette>;

const Palettes = z.object({ philosopher: Palette, developer: Palette, together: Palette });

export function parsePalettes(json: unknown): Record<Mode, ImagePalette> {
  return Palettes.parse(json);
}

/** Covers are 16:9; the ImageSlot reserves this aspect ratio. */
export const ASPECT = { width: 1600, height: 900 } as const;
/** Hard cap per cover file. */
export const SIZE_CAP_BYTES = 200 * 1024;
