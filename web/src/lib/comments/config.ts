// Comment settings for v3 open comments. Every check reads process.env when called, never at module scope.
import { appSecret, isStubEnabled } from "../config";
import type { ItemType, Mode } from "../schema";

/** Comments are open on these modes and types only (docs/interface-v3.md). */
export const COMMENT_MODES = ["philosopher", "together"] as const satisfies readonly Mode[];
export const COMMENT_TYPES = ["post", "article"] as const satisfies readonly ItemType[];
export type CommentMode = (typeof COMMENT_MODES)[number];

export const isCommentMode = (v: string): v is CommentMode => (COMMENT_MODES as readonly string[]).includes(v);

/**
 * Open comments need only a database and a secret (for the IP hash): no sign-in provider. The local stub (PGlite)
 * counts as configured. The proxy sends x-comments: 1 on page responses when this is true.
 */
export function commentsEnabled(): boolean {
  if (isStubEnabled()) return true;
  return Boolean(process.env.DATABASE_URL) && appSecret() != null;
}

/** COMMENTS_SSO_ONLY=1 (or "true"): posting needs a NextAuth session (Google or GitHub). Default off. */
export function commentsSsoOnly(): boolean {
  const v = (process.env.COMMENTS_SSO_ONLY ?? "").trim().toLowerCase();
  return v === "1" || v === "true" || v === "on";
}
