"use client";

// CommentsSlot (docs/interface-v3.md): threaded comments on philosopher and together posts and articles. Semantic HTML
// and class names; comments.css styles them with tokens. The list and the form need JavaScript (comments are live
// while pages are static); without it a <noscript> line says so, and the form is never rendered, so no field can
// ever be submitted as a GET with the email in the URL.
import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import { gaEvent } from "@/lib/analytics/ga-events";
import { commentSucceeded } from "@/lib/analytics/outcomes";
import { linkify } from "@/lib/comments/linkify";
import { COPY } from "@/lib/comments/copy";
import { commentErrorMessage, MAX_NAME_CHARS } from "@/lib/comments/messages";
import { MAX_COMMENT_CHARS } from "@/lib/comments/validate";
import "./comments.css";

export interface PublicComment {
  id: number;
  /** The comment this one sits under; null (or absent) for a top-level comment. */
  parentId?: number | null;
  /** The comment actually answered. Differs from parentId for a reply flattened at depth 4. */
  replyToId?: number | null;
  /** Null for a removed comment kept only as a placeholder. */
  authorName: string | null;
  body: string | null;
  createdAt: string;
  mine: boolean;
  isAuthor?: boolean;
  removed?: boolean;
}

export interface ThreadNode {
  comment: PublicComment;
  children: ThreadNode[];
}

/** Nests the flat list by parentId (one pass). A comment whose parent is not in the list is shown at top level. */
export function buildThread(comments: PublicComment[]): ThreadNode[] {
  const nodes = new Map<number, ThreadNode>(comments.map((c) => [c.id, { comment: c, children: [] }]));
  const roots: ThreadNode[] = [];
  for (const c of comments) {
    const node = nodes.get(c.id) as ThreadNode;
    const parent = c.parentId != null ? nodes.get(c.parentId) : undefined;
    (parent ? parent.children : roots).push(node);
  }
  return roots;
}

/** Visible (not removed) comments below a node: what "+N more" counts. */
export function visibleBelow(node: ThreadNode): number {
  return node.children.reduce((n, c) => n + (c.comment.removed ? 0 : 1) + visibleBelow(c), 0);
}

export type CommentsMode = "philosopher" | "together";

const API = "/api/comments/";

const dateFormat = new Intl.DateTimeFormat("he-IL", { dateStyle: "long", timeZone: "Asia/Jerusalem" });

/** Plain text with http/https/mailto links only. Everything is a React text node: never HTML. */
function Body({ text }: { text: string }) {
  return (
    <p className="comment-body" dir="auto">
      {linkify(text).map((s, i) =>
        s.type === "text" ? (
          <span key={i}>{s.value}</span>
        ) : (
          <a key={i} href={s.href} rel="nofollow ugc noopener" target="_blank">
            {s.label}
          </a>
        ),
      )}
    </p>
  );
}

export interface ReplyContext {
  mode: CommentsMode;
  slug: string;
  ssoOnly?: boolean;
  signedIn?: boolean;
  csrf?: string | null;
  onPosted: (c: PublicComment) => void;
}

function CommentItem({ node, names, reply }: { node: ThreadNode; names: Map<number, string | null>; reply?: ReplyContext }) {
  const c = node.comment;
  const [collapsed, setCollapsed] = useState(false);
  const [replying, setReplying] = useState(false);
  const hidden = visibleBelow(node);
  const answered = c.replyToId != null && c.replyToId !== c.parentId ? names.get(c.replyToId) : null;
  return (
    <li className="comment" id={`comment-${c.id}`} data-mine={c.mine || undefined} data-removed={c.removed || undefined}>
      <article aria-label={c.removed ? COPY.removed : COPY.threadOf(c.authorName ?? "")}>
        {c.removed ? (
          <p className="comment-body comment-body-removed">{COPY.removed}</p>
        ) : (
          <>
            <p className="comment-meta">
              <span className="comment-author" dir="auto">
                {c.authorName}
              </span>
              {c.isAuthor ? <span className="comment-badge">{COPY.authorBadge}</span> : null}
              <time className="comment-date" dateTime={c.createdAt}>
                {dateFormat.format(new Date(c.createdAt))}
              </time>
            </p>
            {answered ? (
              <span className="comment-replyto" dir="auto">
                {COPY.replyingTo(answered)}
              </span>
            ) : null}
            <Body text={c.body ?? ""} />
            {reply ? (
              <span className="comment-actions">
                <button type="button" onClick={() => setReplying((v) => !v)} aria-expanded={replying} aria-label={COPY.replyTo(c.authorName ?? "")}>
                  <span aria-hidden="true">↩ </span>
                  {COPY.reply}
                </button>
                {node.children.length > 0 ? (
                  <button type="button" onClick={() => setCollapsed((v) => !v)} aria-expanded={!collapsed}>
                    {collapsed ? `+ ${COPY.expand}` : `− ${COPY.collapse}`}
                  </button>
                ) : null}
              </span>
            ) : null}
          </>
        )}
        {c.removed && reply && node.children.length > 0 ? (
          <span className="comment-actions">
            <button type="button" onClick={() => setCollapsed((v) => !v)} aria-expanded={!collapsed}>
              {collapsed ? `+ ${COPY.expand}` : `− ${COPY.collapse}`}
            </button>
          </span>
        ) : null}
        {reply && replying ? (
          <CommentForm
            mode={reply.mode}
            slug={reply.slug}
            ssoOnly={reply.ssoOnly}
            signedIn={reply.signedIn}
            csrf={reply.csrf}
            replyTo={c.id}
            onCancel={() => setReplying(false)}
            onPosted={(posted) => {
              setReplying(false);
              setCollapsed(false);
              reply.onPosted(posted);
            }}
          />
        ) : null}
        {node.children.length > 0 && !collapsed ? (
          <ol className="comment-replies">
            {node.children.map((child) => (
              <CommentItem key={child.comment.id} node={child} names={names} reply={reply} />
            ))}
          </ol>
        ) : null}
        {node.children.length > 0 && collapsed && hidden > 0 ? (
          <button type="button" className="comment-more" onClick={() => setCollapsed(false)}>
            {hidden === 1 ? COPY.moreOne : COPY.more(hidden)}
          </button>
        ) : null}
      </article>
    </li>
  );
}

export function CommentList({ comments, reply }: { comments: PublicComment[]; reply?: ReplyContext }) {
  useEffect(() => {
    // A mail links to #comment-<id>: scroll to it once the thread is on the page.
    const m = /^#comment-(\d+)$/.exec(window.location.hash);
    document.getElementById(m ? `comment-${m[1]}` : "")?.scrollIntoView({ block: "center" });
  }, [comments.length]);
  if (comments.length === 0) return <p className="comments-empty">עדיין אין תגובות. אפשר להיות הראשונים.</p>;
  const names = new Map(comments.map((c) => [c.id, c.authorName]));
  return (
    <ol className="comments-list">
      {buildThread(comments).map((node) => (
        <CommentItem key={node.comment.id} node={node} names={names} reply={reply} />
      ))}
    </ol>
  );
}

type FormState = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "error"; message: string };

export interface CommentFormProps {
  mode: CommentsMode;
  slug: string;
  ssoOnly?: boolean;
  signedIn?: boolean;
  csrf?: string | null;
  onPosted: (c: PublicComment) => void;
  /** Set when the form answers a comment (an inline reply). */
  replyTo?: number;
  onCancel?: () => void;
}

export function CommentForm({ mode, slug, ssoOnly = false, signedIn = false, csrf = null, onPosted, replyTo, onCancel }: CommentFormProps) {
  const uid = useId();
  const ids = {
    name: `${uid}-name`,
    email: `${uid}-email`,
    emailHint: `${uid}-email-hint`,
    notify: `${uid}-notify`,
    notifyHint: `${uid}-notify-hint`,
    body: `${uid}-body`,
    error: `${uid}-error`,
    status: `${uid}-status`,
  };
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [body, setBody] = useState("");
  const [notifyReplies, setNotifyReplies] = useState(false);
  const [state, setState] = useState<FormState>({ kind: "idle" });

  if (ssoOnly && !signedIn) {
    return (
      <p className="comments-signin">
        התגובות פתוחות כרגע רק למחוברים. <a href="/api/auth/signin/">התחברות עם Google או GitHub</a>
      </p>
    );
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const website = (new FormData(e.currentTarget).get("website") as string | null) ?? "";
    setState({ kind: "sending" });
    try {
      const headers: Record<string, string> = { "content-type": "application/json" };
      if (csrf) headers["x-csrf-token"] = csrf;
      const res = await fetch(API, {
        method: "POST",
        credentials: "same-origin",
        headers,
        body: JSON.stringify({
          mode, slug, name, email, body, website,
          ...(replyTo != null ? { replyTo } : {}),
          ...(email.trim() && notifyReplies ? { notifyReplies: true } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { comment?: PublicComment; error?: string; message?: string };
      if (res.ok && data.comment) {
        if (commentSucceeded(res.status, data)) gaEvent("comment_submit");
        setBody("");
        setState({ kind: "sent" });
        onPosted(data.comment);
        return;
      }
      const code = res.status === 503 ? "unavailable" : (data.error ?? "unknown");
      setState({ kind: "error", message: data.message ?? commentErrorMessage(code) });
    } catch {
      setState({ kind: "error", message: commentErrorMessage("network") });
    }
  }

  const error = state.kind === "error" ? state.message : null;
  return (
    <form className={replyTo != null ? "comments-form comment-reply-form" : "comments-form"} method="post" action={API} noValidate onSubmit={onSubmit} aria-describedby={error ? ids.error : undefined}>
      {ssoOnly ? null : (
        <>
          <div className="comments-field">
            <label htmlFor={ids.name} className="comments-label">
              שם לתצוגה
            </label>
            <input
              id={ids.name}
              className="comments-input"
              name="name"
              type="text"
              autoComplete="name"
              dir="auto"
              required
              maxLength={MAX_NAME_CHARS}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="comments-field">
            <label htmlFor={ids.email} className="comments-label">
              מייל (לא חובה)
            </label>
            <input
              id={ids.email}
              className="comments-input"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              dir="ltr"
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-describedby={ids.emailHint}
            />
            <p id={ids.emailHint} className="comments-hint">
              המייל לא יוצג באתר ולא יימסר לאיש.
            </p>
          </div>
          {email.trim() ? (
            <div className="comments-field comment-notify">
              <input id={ids.notify} type="checkbox" checked={notifyReplies} onChange={(e) => setNotifyReplies(e.target.checked)} aria-describedby={ids.notifyHint} />
              <div>
                <label htmlFor={ids.notify}>{COPY.notify}</label>
                <p id={ids.notifyHint} className="comments-hint">
                  {COPY.notifyHint}
                </p>
              </div>
            </div>
          ) : null}
        </>
      )}
      <div className="comments-field">
        <label htmlFor={ids.body} className="comments-label">
          {replyTo != null ? COPY.replyLabel : COPY.commentLabel}
        </label>
        <textarea
          id={ids.body}
          className="comments-textarea"
          name="body"
          dir="auto"
          required
          rows={replyTo != null ? 3 : 5}
          maxLength={MAX_COMMENT_CHARS}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        {/* r6 G11: no helper text under the field. The limits (length, links) stay enforced server-side, and its
            error messages say what to fix. */}
      </div>
      {/* Honeypot: hidden from people and assistive tech; bots that fill it are dropped. */}
      <div className="comments-hp" hidden aria-hidden="true">
        <label htmlFor={`${uid}-website`}>אתר</label>
        <input id={`${uid}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>
      {error ? (
        <p id={ids.error} className="comments-error" role="alert">
          {error}
        </p>
      ) : null}
      <span className="comment-form-actions">
        <button type="submit" className="comments-submit btn btn-primary" disabled={state.kind === "sending"} aria-disabled={state.kind === "sending" || undefined}>
          {state.kind === "sending" ? "שולח…" : replyTo != null ? COPY.publishReply : COPY.publish}
        </button>
        {onCancel ? (
          <button type="button" className="comment-reply-cancel" onClick={onCancel}>
            {COPY.cancelReply}
          </button>
        ) : null}
      </span>
      <p id={ids.status} className="comments-status" role="status" aria-live="polite">
        {state.kind === "sent" ? "התגובה פורסמה." : ""}
      </p>
    </form>
  );
}

type SlotState =
  | { kind: "loading" }
  | { kind: "unavailable" }
  | { kind: "ready"; comments: PublicComment[]; ssoOnly: boolean; signedIn: boolean; csrf: string | null };

export interface CommentsSlotProps {
  mode: CommentsMode;
  slug: string;
  heading?: string;
}

export function CommentsSlot({ mode, slug, heading = "תגובות" }: CommentsSlotProps) {
  const headingId = `${useId()}-heading`;
  const [state, setState] = useState<SlotState>({ kind: "loading" });

  const load = useCallback(async () => {
    try {
      // The page is static; the proxy marks its response with x-comments: 1 when comments are switched on. Asking
      // the page itself (HEAD) first means an unconfigured site never makes a failing API request.
      const head = await fetch(window.location.pathname, { method: "HEAD", credentials: "same-origin" });
      if (head.headers.get("x-comments") !== "1") return setState({ kind: "unavailable" });
      const res = await fetch(`${API}?mode=${encodeURIComponent(mode)}&slug=${encodeURIComponent(slug)}`, {
        credentials: "same-origin",
        headers: { accept: "application/json" },
      });
      if (!res.ok || !(res.headers.get("content-type") ?? "").includes("json")) return setState({ kind: "unavailable" });
      const data = await res.json();
      if (data?.configured !== true || !Array.isArray(data.comments)) return setState({ kind: "unavailable" });
      setState({ kind: "ready", comments: data.comments, ssoOnly: data.ssoOnly === true, signedIn: data.user != null, csrf: data.csrf ?? null });
    } catch {
      setState({ kind: "unavailable" });
    }
  }, [mode, slug]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial client-side load
    void load();
  }, [load]);

  const onPosted = (c: PublicComment) => setState((s) => (s.kind === "ready" ? { ...s, comments: [...s.comments, c] } : s));

  return (
    <section className="comments" id="comments" aria-labelledby={headingId}>
      <h2 id={headingId} className="comments-heading">
        {heading}
      </h2>
      <noscript>
        <p className="comments-noscript">כדי לקרוא ולכתוב תגובות צריך להפעיל JavaScript בדפדפן.</p>
      </noscript>
      {state.kind === "loading" ? (
        <p className="comments-loading" role="status">
          טוען תגובות…
        </p>
      ) : state.kind === "unavailable" ? (
        <p className="comments-unavailable">{commentErrorMessage("unavailable")}</p>
      ) : (
        <>
          <CommentList
            comments={state.comments}
            reply={{ mode, slug, ssoOnly: state.ssoOnly, signedIn: state.signedIn, csrf: state.csrf, onPosted }}
          />
          <CommentForm mode={mode} slug={slug} ssoOnly={state.ssoOnly} signedIn={state.signedIn} csrf={state.csrf} onPosted={onPosted} />
        </>
      )}
    </section>
  );
}

export default CommentsSlot;
