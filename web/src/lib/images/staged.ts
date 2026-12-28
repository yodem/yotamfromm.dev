// Where an item's cover can be shown from. Published covers live in public/media/<slug>/cover.webp (promoted on
// publish). Drafts' covers stay staged in web/scripts/images/proposed/<slug>/ (never under public/), and only the
// local draft preview (PREVIEW_DRAFTS=1, never on Vercel) may show them, through /preview-media/<slug>/.
import fs from "node:fs";
import path from "node:path";
import { previewDrafts } from "../preview";

const SAFE_SLUG = /^[a-z0-9][a-z0-9-]*$/;
const MEDIA_SRC = /^\/media\/([a-z0-9][a-z0-9-]*)\/cover\.webp$/;

export const stagedCoverFile = (slug: string): string | undefined =>
  SAFE_SLUG.test(slug) ? path.join(process.cwd(), "scripts", "images", "proposed", slug, "cover.webp") : undefined;

const publicFile = (src: string): string => path.join(process.cwd(), "public", ...src.split("/").filter(Boolean));

/** The URL to show for an item's image, or undefined when there is nothing to show (the slot draws its placeholder). */
export function coverUrl(src: string | undefined, env: Record<string, string | undefined> = process.env): string | undefined {
  if (!src) return undefined;
  const m = MEDIA_SRC.exec(src);
  if (!m) return src; // a manual image elsewhere: shown as given
  if (fs.existsSync(publicFile(src))) return src;
  if (previewDrafts(env)) {
    const staged = stagedCoverFile(m[1]);
    if (staged && fs.existsSync(staged)) return `/preview-media/${m[1]}/`;
  }
  return undefined;
}
