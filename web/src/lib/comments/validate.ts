import { z } from "zod";

export const MAX_COMMENT_CHARS = 2000;
export const MAX_LINKS = 2;
// http(s) and mailto (the set linkify() makes clickable), plus bare www. addresses, which spam uses to dodge the cap.
const LINK = /(?:https?:\/\/|mailto:|www\.)[^\s<>]+/gi;

export type CommentError = "too_long" | "too_many_links" | "empty";

export function countLinks(text: string): number {
  return text.match(LINK)?.length ?? 0;
}

// Control characters other than newline and tab (kept so Hebrew and line breaks survive).
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Plain text in, plain text out. HTML is never interpreted here or on output (React escapes it). */
export function validateComment(body: string): { ok: true; text: string } | { ok: false; error: CommentError } {
  const text = body.replace(CONTROL, "").replace(/\r\n?/g, "\n").trim();
  if (!text) return { ok: false, error: "empty" };
  if (text.length > MAX_COMMENT_CHARS) return { ok: false, error: "too_long" };
  if (countLinks(text) > MAX_LINKS) return { ok: false, error: "too_many_links" };
  return { ok: true, text };
}

const SLUG = /^[a-z0-9][a-z0-9-]{0,100}$/;

// Explicit field allowlist: strict() rejects any unknown key, so a client cannot set author, status or id.
// The body has no max here on purpose: validateComment gives the specific error.
const commentRequest = z
  .object({
    post: z.string().regex(SLUG),
    body: z.string().max(20_000),
    website: z.string().max(200).optional(),
  })
  .strict();

export type ParsedComment = { post: string; body: string };

export function parseCommentRequest(
  input: unknown,
): { ok: true; value: ParsedComment } | { ok: false; error: CommentError | "invalid" | "spam" } {
  const parsed = commentRequest.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  if (parsed.data.website) return { ok: false, error: "spam" }; // honeypot must be empty
  const body = validateComment(parsed.data.body);
  if (!body.ok) return body;
  return { ok: true, value: { post: parsed.data.post, body: body.text } };
}
