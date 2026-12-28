// One cover per item: build the prompt, run the chosen provider (Codex / Gemini / placeholder), fall back to the
// placeholder on any provider failure, encode WebP under the cap, and stage cover.webp + cover.prompt.txt in
// PROPOSED_DIR/<slug>/, which is NOT under public/: Next serves public/ on every deploy and export-public copies it
// wholesale, so a proposed cover or its prompt there would leak a draft's title and thesis whatever its status.
// promoteCover copies the WebP (never the prompt) to public/media/<slug>/ once the item is published. Returns the
// `image` fields for the item (src is the final public URL, /media/<slug>/cover.webp). All I/O is injected.
import type { Mode } from "../schema";
import type { ImageGenerator } from "./providers";
import type { Encoded, EncodeOptions } from "./encode";
import type { ImagePalette } from "./palette";
import type { ImagePromptInput } from "./prompt";
// Only type imports here: regenerate.mjs loads these modules with Node's type stripping, which does not resolve
// extensionless sibling imports, so the prompt builder and the palette arrive through CoverDeps.

export interface CoverItem {
  slug: string;
  mode: Mode;
  title: string;
  centralIdea: string;
  concreteImage: string;
  /** One line naming the sentence or idea of the piece that the concrete image illustrates (goes into the prompt). */
  why: string;
  /** Hebrew alt text describing the generated image. */
  alt: string;
  /** Hebrew alt text for the placeholder (it does not show the concrete image). */
  placeholderAlt: string;
}

/** Where proposed covers wait for approval, relative to the repo root. Never under public/. */
export const PROPOSED_DIR = "web/scripts/images/proposed";

const underPublic = (dir: string): boolean => dir.split(/[\\/]+/).includes("public");

export interface CoverDeps {
  /** The staging dir for proposed covers (absolute PROPOSED_DIR in the CLI). Must not be under public/. */
  stagingDir: string;
  buildPrompt: (input: ImagePromptInput, styleGuideMd: string) => string;
  palettes: Record<Mode, ImagePalette>;
  aspect: { width: number; height: number };
  capBytes: number;
  codex: (prompt: string) => Promise<Buffer>;
  gemini: (prompt: string) => Promise<Buffer>;
  placeholderSvg: (slug: string, p: ImagePalette, size: { width: number; height: number }) => string;
  encode: (input: Buffer, opts: EncodeOptions) => Promise<Encoded>;
  mkdir: (dir: string) => Promise<void>;
  writeFile: (file: string, data: Buffer | string) => Promise<void>;
}

export interface CoverResult {
  image: { src: string; alt: string; prompt: string; provider: "codex" | "gemini" | "placeholder" };
  bytes: number;
  quality: number;
  fallbackReason?: string;
}

const SAFE_SLUG = /^[a-z0-9][a-z0-9-]*$/;

export async function generateCover(
  item: CoverItem,
  styleGuideMd: string,
  choice: { provider: ImageGenerator; fallbackReason?: string },
  d: CoverDeps,
): Promise<CoverResult> {
  if (!SAFE_SLUG.test(item.slug)) throw new Error(`unsafe slug "${item.slug}"`);
  if (underPublic(d.stagingDir)) throw new Error(`staging dir "${d.stagingDir}" is under public/; proposed covers must stay private`);
  const prompt = d.buildPrompt(item, styleGuideMd);
  let provider = choice.provider;
  let fallbackReason = choice.fallbackReason;
  let raw: Buffer | undefined;
  if (provider === "codex" || provider === "gemini") {
    try {
      raw = await (provider === "codex" ? d.codex : d.gemini)(prompt);
    } catch (e) {
      fallbackReason = `${provider} failed: ${e instanceof Error ? e.message : String(e)}`;
      provider = "placeholder";
    }
  }
  if (!raw) raw = Buffer.from(d.placeholderSvg(item.slug, d.palettes[item.mode], d.aspect));
  const enc = await d.encode(raw, { ...d.aspect, capBytes: d.capBytes });
  if (enc.buffer.length > d.capBytes) throw new Error(`encoded cover is over the cap (${enc.buffer.length} bytes)`);
  const dir = `${d.stagingDir.replace(/\/$/, "")}/${item.slug}`;
  await d.mkdir(dir);
  await d.writeFile(`${dir}/cover.webp`, enc.buffer);
  await d.writeFile(`${dir}/cover.prompt.txt`, prompt);
  return {
    image: {
      src: `/media/${item.slug}/cover.webp`,
      alt: provider === "placeholder" ? item.placeholderAlt : item.alt,
      prompt,
      provider,
    },
    bytes: enc.buffer.length,
    quality: enc.quality,
    ...(fallbackReason ? { fallbackReason } : {}),
  };
}

export interface PromoteDeps {
  stagingDir: string;
  publicMediaDir: string;
  mkdir: (dir: string) => Promise<void>;
  copyFile: (from: string, to: string) => Promise<void>;
}

/**
 * Copy a staged cover to public/media/<slug>/cover.webp, only for a published item. The prompt stays staged (it is
 * already in the item's image.prompt). Called by whoever publishes (the admin publish action or the lead).
 */
export async function promoteCover(item: { slug: string; status: string }, d: PromoteDeps): Promise<string> {
  if (!SAFE_SLUG.test(item.slug)) throw new Error(`unsafe slug "${item.slug}"`);
  if (item.status !== "published") throw new Error(`"${item.slug}" is ${item.status}; only a published item's cover goes public`);
  const from = `${d.stagingDir.replace(/\/$/, "")}/${item.slug}/cover.webp`;
  const dir = `${d.publicMediaDir.replace(/\/$/, "")}/${item.slug}`;
  await d.mkdir(dir);
  await d.copyFile(from, `${dir}/cover.webp`);
  return `${dir}/cover.webp`;
}
