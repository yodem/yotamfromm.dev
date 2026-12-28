import { CHARACTER, type CharacterPose } from "../guide/character-manifest";
import type { ErrorCode, ErrorMode } from "./copy";

export interface PoseImage { src: string; width: number; height: number }

/**
 * The pose image of an error page: `<mode>-<code>` (or "admin-403") once its file exists (the generated manifest in
 * guide/character-manifest.ts is null until `character.mjs --sync` finds the file), otherwise the mode's own figure,
 * otherwise the base. Home and the admin use the base. Works on the server and in the client error boundaries.
 */
export function errorPose(key: `${ErrorMode}-${ErrorCode}` | "admin-403"): PoseImage {
  const own = CHARACTER[key as CharacterPose];
  if (own) return own;
  const mode = key.split("-")[0];
  const mine = mode === "home" || mode === "admin" ? null : CHARACTER[mode as CharacterPose];
  return (mine ?? CHARACTER.base)!;
}
