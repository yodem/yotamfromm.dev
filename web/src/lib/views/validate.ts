// The view-count requests: an explicit allowlist ({mode, slug}), the same slug shape as the comments.
import { z } from "zod";
import { MODES, type Mode } from "../schema";

const SLUG = /^[a-z0-9][a-z0-9-]{0,100}$/;
export const MAX_KEYS = 50;

export interface ItemKey {
  mode: Mode;
  slug: string;
}

const post = z.object({ mode: z.enum(MODES), slug: z.string().regex(SLUG) }).strict();

export function parseViewPost(input: unknown): { ok: true; value: ItemKey } | { ok: false } {
  const r = post.safeParse(input);
  return r.success ? { ok: true, value: r.data } : { ok: false };
}

const isMode = (v: string): v is Mode => (MODES as readonly string[]).includes(v);

/** `?items=mode/slug,mode/slug`: invalid entries dropped, duplicates removed, at most MAX_KEYS. */
export function parseItemKeys(raw: string | null): ItemKey[] {
  const out: ItemKey[] = [];
  const seen = new Set<string>();
  for (const part of (raw ?? "").split(",")) {
    const [mode, slug, ...rest] = part.trim().split("/");
    if (rest.length || !mode || !slug || !isMode(mode) || !SLUG.test(slug)) continue;
    const key = `${mode}/${slug}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ mode, slug });
    if (out.length === MAX_KEYS) break;
  }
  return out;
}

export const keyOf = (k: ItemKey): string => `${k.mode}/${k.slug}`;
