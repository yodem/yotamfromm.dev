// v3 comment request: an explicit allowlist, a display name, an optional email that is never shown, a honeypot.
// Text is never Unicode-normalised: NFC reorders Hebrew points (dagesh, vowels, shin dot), so what a reader typed
// is stored and returned byte for byte, minus control characters.
import { z } from "zod";
import { COMMENT_MODES, type CommentMode } from "./config";
import { MAX_NAME_CHARS } from "./messages";
import { validateComment, type CommentError } from "./validate";

const SLUG = /^[a-z0-9][a-z0-9-]{0,100}$/;

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001F\u007F-\u009F]/g;
// Bidi embeddings, overrides and isolates: a name could otherwise reverse the text around it. LRM/RLM stay.
const BIDI = /[‪-‮⁦-⁩]/g;

export function cleanName(raw: string): string {
  return raw.replace(CONTROL, " ").replace(BIDI, "").replace(/\s+/g, " ").trim();
}

const request = z
  .object({
    mode: z.string().max(20),
    slug: z.string().max(101),
    name: z.string().max(500).optional(),
    email: z.string().max(500).optional(),
    body: z.string().max(20_000),
    website: z.string().max(200).optional(),
    /** The id of the comment being answered; absent for a top-level comment. */
    replyTo: z.number().int().positive().max(2_000_000_000).optional(),
    /** "Mail me when someone replies". Ignored without an email. */
    notifyReplies: z.boolean().optional(),
  })
  .strict();

export type OpenCommentError = CommentError | "invalid" | "spam" | "not_found" | "name_too_long" | "invalid_email";

export interface OpenComment {
  mode: CommentMode;
  slug: string;
  /** Cleaned display name, possibly "" (the route decides whether a name is required). */
  name: string;
  email: string | null;
  body: string;
  replyTo: number | null;
  /** True only when the box was ticked AND an email was given. */
  notifyReplies: boolean;
}

const email = z.email().max(254);

export function parseOpenComment(input: unknown): { ok: true; value: OpenComment } | { ok: false; error: OpenCommentError } {
  const parsed = request.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const d = parsed.data;
  if (d.website) return { ok: false, error: "spam" }; // honeypot must be empty
  if (!(COMMENT_MODES as readonly string[]).includes(d.mode) || !SLUG.test(d.slug)) return { ok: false, error: "not_found" };
  const name = cleanName(d.name ?? "");
  if (name.length > MAX_NAME_CHARS) return { ok: false, error: "name_too_long" };
  const rawEmail = (d.email ?? "").trim();
  if (rawEmail && !email.safeParse(rawEmail).success) return { ok: false, error: "invalid_email" };
  const body = validateComment(d.body);
  if (!body.ok) return body;
  return {
    ok: true,
    value: {
      mode: d.mode as CommentMode,
      slug: d.slug,
      name,
      email: rawEmail ? rawEmail.toLowerCase() : null,
      body: body.text,
      replyTo: d.replyTo ?? null,
      notifyReplies: Boolean(rawEmail) && d.notifyReplies === true,
    },
  };
}

export const isSlug = (v: string): boolean => SLUG.test(v);
