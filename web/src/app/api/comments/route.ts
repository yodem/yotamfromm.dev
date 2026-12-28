// v3 comments on philosopher and together posts and articles, keyed by mode + slug, as threads.
//   GET  /api/comments/?mode=<mode>&slug=<slug>  → { configured, ssoOnly, comments, user, csrf }
//        comments is flat, oldest first; parentId nests them (depth 4 at most). A removed comment that still has
//        visible replies is a placeholder: removed true, authorName and body null.
//   POST /api/comments/ { mode, slug, name, email?, body, website, replyTo?, notifyReplies? }  → 201 { comment }
// Open by default: a display name and an optional email that is stored but never returned. COMMENTS_SSO_ONLY=1
// switches posting to signed-in readers only (NextAuth session + per-user CSRF token).
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { appSecret, isStubEnabled } from "@/lib/config";
import { makeCsrfToken, sameOrigin, verifyCsrfToken } from "@/lib/csrf";
import { clientIp, json, notConfigured, unavailable } from "@/lib/http";
import { getItem } from "@/lib/items";
import { itemUrl } from "@/lib/newsletter/digest";
import { notifyNewComment } from "@/lib/notify";
import { isAllowlisted } from "@/lib/admin-guard";
import { siteUrl } from "@/lib/site";
import { getSession } from "@/lib/session";
import { COMMENT_TYPES, commentsEnabled, commentsSsoOnly, isCommentMode } from "@/lib/comments/config";
import { commentErrorMessage, MAX_NAME_CHARS } from "@/lib/comments/messages";
import { cleanName, isSlug, parseOpenComment } from "@/lib/comments/open";
import { hashIp, RATE_LIMIT } from "@/lib/comments/ratelimit";
import { maybeSendConfirm, notifyReply } from "@/lib/comments/mails";
import { getCommentStore, type StoredComment } from "@/lib/comments/store";
import { loadReplyChain, planReply, readerThread } from "@/lib/comments/thread";

export const dynamic = "force-dynamic";

/** The only shape a comment leaves the server in. No email, no author id, no IP hash. */
const publicComment = (c: StoredComment, uid?: string) => {
  const gone = c.status !== "visible"; // a placeholder: the name and the body never leave the server
  return {
    id: c.id,
    parentId: c.parentId,
    replyToId: c.replyToId,
    authorName: gone ? null : c.authorName,
    body: gone ? null : c.body,
    createdAt: c.createdAt,
    mine: !gone && uid != null && c.authorId === uid,
    isAuthor: !gone && c.isAuthor,
    removed: gone,
  };
};

/**
 * Open on philosopher and together posts and articles whose `comments` is not false. Published items only, except on
 * the local stub (no Vercel), where every item is still a draft and the review site needs comments to work.
 */
function commentableItem(mode: string, slug: string) {
  if (!isCommentMode(mode) || !isSlug(slug)) return null;
  const item = getItem(mode, slug, { includeDrafts: isStubEnabled() });
  return item != null && (COMMENT_TYPES as readonly string[]).includes(item.type) && item.comments !== false ? item : null;
}
const commentable = (mode: string, slug: string): boolean => commentableItem(mode, slug) != null;

const fail = (code: string, status: number, headers?: Record<string, string>, extra: Record<string, unknown> = {}) =>
  json({ error: code, message: commentErrorMessage(code), ...extra }, status, headers);

/** A store or database failure is a retryable 503 with a one-line log (error name only: no query, no secret). */
function storeDown(where: string, err: unknown): Response {
  console.error(`comments ${where}: store unavailable (${err instanceof Error ? err.name : "unknown"})`);
  return unavailable();
}

export async function GET(req: Request) {
  if (!commentsEnabled()) return notConfigured();
  const params = new URL(req.url).searchParams;
  const mode = params.get("mode") ?? "";
  const slug = params.get("slug") ?? "";
  const secret = appSecret();
  let comments;
  try {
    // Inside the try: one malformed content file makes getItem throw, and that must be a 503, not a 500.
    if (!commentable(mode, slug)) return json({ error: "not_found" }, 404);
    const store = await getCommentStore();
    if (!store || !secret) return notConfigured();
    comments = readerThread(await store.listAll(mode, slug));
  } catch (err) {
    return storeDown("GET", err);
  }
  const session = await getSession();
  return json({
    configured: true,
    ssoOnly: commentsSsoOnly(),
    comments: comments.map((c) => publicComment(c, session?.user.uid)),
    user: session ? { name: session.user.name ?? null } : null,
    csrf: session ? makeCsrfToken(secret, session.user.uid) : null,
  });
}

export async function POST(req: Request) {
  if (!commentsEnabled()) return notConfigured();
  const secret = appSecret();
  let store;
  try {
    store = await getCommentStore();
  } catch (err) {
    return storeDown("POST", err);
  }
  if (!store || !secret) return notConfigured();

  // 1. origin: anonymous posts have no per-user token, so same-origin plus a JSON-only body (which a cross-site
  //    form cannot send without a CORS preflight) stand in for it. SameSite=Lax cookies cover the SSO path too.
  if (!sameOrigin(req.headers.get("origin"), req.headers.get("host"))) return fail("csrf", 403);
  if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return fail("unsupported", 415);

  // The body is read once here; an unreadable body still answers 400 only after the SSO-only check below.
  let raw: unknown;
  let unreadable = false;
  try {
    raw = await req.json();
  } catch {
    unreadable = true;
  }

  // 2. SSO-only switch: the author is the session, never the body, and the CSRF token is per user.
  const ssoOnly = commentsSsoOnly();
  // The session is read in open mode too: only to mark the site author's own comments (badge) and to give them a
  // stable author id. A reader's session never changes how an open comment is attributed.
  const session = await getSession();
  const isAuthor = isAllowlisted(session);
  if (ssoOnly) {
    if (!session) return fail("unauthenticated", 401);
    if (!verifyCsrfToken(secret, session.user.uid, req.headers.get("x-csrf-token"))) return fail("csrf", 403);
  }

  // 3. validate with an explicit field allowlist
  if (unreadable) return fail("invalid", 400);
  const parsed = parseOpenComment(raw);
  if (!parsed.ok && parsed.error === "spam") {
    // Honeypot: answer exactly like a success so the bot learns nothing; store nothing, notify no one.
    const r = raw as { name?: unknown; body?: unknown };
    return json(
      {
        comment: {
          id: 0, parentId: null, replyToId: null, authorName: String(r.name ?? "").slice(0, MAX_NAME_CHARS), body: String(r.body ?? ""),
          createdAt: new Date().toISOString(), mine: false, isAuthor: false, removed: false,
        },
      },
      201,
    );
  }
  if (!parsed.ok) return fail(parsed.error, parsed.error === "not_found" ? 404 : 400);
  const c = parsed.value;
  let item;
  try {
    item = commentableItem(c.mode, c.slug);
  } catch (err) {
    return storeDown("POST", err);
  }
  if (!item) return fail("not_found", 404);

  // SSO-only: the name comes from the provider, never the body (no posting as someone else).
  const sessionName = session ? cleanName(session.user.name ?? "").slice(0, MAX_NAME_CHARS) : "";
  const authorName = ssoOnly ? sessionName : c.name || (isAuthor ? sessionName : "");
  if (!authorName) return fail("name_required", 400);
  // Open comments get a fresh id each time: a shared id would put every anonymous reader in one rate-limit bucket,
  // and an id derived from the IP would outlive the 30-day IP-hash purge. The IP bucket does the limiting.
  const authorId = ssoOnly || isAuthor ? (session as NonNullable<typeof session>).user.uid : `anon:${randomUUID()}`;
  const ipHash = hashIp(clientIp(req), secret);

  let added;
  try {
    // 4. authorize: a signed-in reader an admin removed twice is blocked
    if (session && (await store.removedCount(session.user.uid)) >= 2) return fail("blocked", 403);
    // A reply attaches to a visible comment of this same item; on level 4 it stays on level 4 (see planReply).
    let place: { parentId: number | null; replyToId: number | null } = { parentId: null, replyToId: null };
    if (c.replyTo != null) {
      const plan = planReply(await loadReplyChain(store, c.replyTo), c.mode, c.slug, c.replyTo);
      if (!plan.ok) return fail(plan.reason, plan.reason === "not_found" ? 404 : 409);
      place = plan;
    }
    // 5. rate limit (3 per 10 minutes per author and per IP hash) and insert, as one atomic database step
    added = await store.addIfAllowed(
      {
        mode: c.mode, postSlug: c.slug, authorName, authorId, body: c.body, ipHash, authorEmail: c.email,
        parentId: place.parentId, replyToId: place.replyToId, isAuthor, notifyReplies: c.notifyReplies,
      },
      RATE_LIMIT,
    );
  } catch (err) {
    return storeDown("POST", err);
  }
  if (!added.ok && "targetRemoved" in added) return fail("target_removed", 409); // removed between the check and the insert
  if (!added.ok) {
    return fail("rate_limited", 429, { "retry-after": String(added.retryAfterSeconds) }, { retryAfterSeconds: added.retryAfterSeconds });
  }
  return created201(added.comment, session?.user.uid, { store, secret, item, email: c.email, notifyReplies: c.notifyReplies });
}

interface AfterCtx {
  store: NonNullable<Awaited<ReturnType<typeof getCommentStore>>>;
  secret: string;
  item: NonNullable<ReturnType<typeof commentableItem>>;
  email: string | null;
  notifyReplies: boolean;
}

function created201(created: StoredComment, uid: string | undefined, ctx: AfterCtx): Response {
  // The comment is saved and visible: no mail decides the response. All of it runs after the response, each mail
  // bounded by the mail timeout (the stub mailer when RESEND_API_KEY is unset), each failure swallowed.
  const title = ctx.item.title || created.postSlug;
  const pageUrl = itemUrl(siteUrl(), ctx.item);
  const work = async () => {
    await notifyNewComment({
      mode: created.mode, postSlug: created.postSlug, authorName: created.authorName, body: created.body,
      title, url: `${pageUrl}#comment-${created.id}`, isReply: created.replyToId != null,
    }).catch(() => false);
    if (created.replyToId != null) {
      await notifyReply(ctx.store, {
        targetId: created.replyToId, replyId: created.id, replierId: created.authorId, replierEmail: ctx.email,
        replierName: created.authorName, body: created.body, title, pageUrl, secret: ctx.secret,
      }).catch(() => false);
    }
    if (ctx.notifyReplies && ctx.email) {
      await maybeSendConfirm(ctx.store, { commentId: created.id, email: ctx.email, title, secret: ctx.secret }).catch(() => false);
    }
  };
  try {
    after(work);
  } catch {
    void work(); // outside a request scope (not expected in production): still never awaited
  }
  return json({ comment: publicComment(created, uid) }, 201);
}
