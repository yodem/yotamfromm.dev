# Threads, mail, error pages, cover and body media — design (2026-11-03)

Status: approved in brainstorm by Yotam (mockups: `.superpowers/brainstorm/5729-1793697292/content/`
`error-pages.html`, `article-page.html`). Base: `origin/main` 24c5840. Branch `feat/threads-errors-media`,
worktree `~/dev/yotam-site-tem`.

## Why

Yotam's own words (Trove, Personal · Projects & Journals, 2026-11-03; Website Guidebook R-SS-32, R-TE-20):
- "i want to be able to reply to a comment and a nested thread like reddit".
- "the resend email are being sent to the promotion section on gmail so be explicit in your titles and make the
  body formatted better".
- Error pages "respectively to the route": a variation of the mode's character with a sentence about the mode's
  world that is a bit funny; per status code a new image: 404 confused, 403 blocking you from entering, 500 sick.
- The article cover "looks kind of weird on the side" (desktop: the cover sits in a ~40% right column with an
  empty block). Chosen: option B, half and half.
- "support adding images/videos for my content - they would appear below the thesis so they wont be near the
  image of the content"; only when added, optional.
- "make it and rest of the texts gender neutral": all Hebrew interface wording that addresses the reader.

The rejected `feat/admin-radar` branch (r15) built threading and a mail layout inside a much larger change Yotam
judged poor. Its comment/mail files are reference to port, not to merge.

## Goals

1. **Threaded comments** (philosopher and together items that allow comments, as today).
   - A reply action on every visible comment; nesting shown to depth 4; a reply to a depth-4 comment is stored
     with that comment's parent as its parent (flattened to depth 4, as Reddit does) and shows "↩ <name>" before it.
   - A thread line per level; collapse/expand a thread; "+ N more replies" when a thread is folded.
   - Yotam's own comments (admin session) carry an author badge ("הכותב" / "author").
   - A removed comment keeps its place with "התגובה הוסרה" so its replies still anchor; it takes no new replies.
   - Reply notifications by mail only for a commenter who ticked "send me mail when someone replies" and confirmed
     it through a confirmation mail (double opt-in); every reply mail carries a one-click stop link.
   - All existing gates stay: same-origin, JSON only, field allowlist and link limit, honeypot, rate limit
     (3 / 10 min per author and IP hash), SSO-only mode and CSRF, removed-twice block, 30-day IP-hash purge. A reply
     counts against the same rate limit.
   - The owner still gets a mail on every new comment and reply.
2. **Mail that reads as personal mail.** One shared layout for every mail the site sends (owner and reader):
   heading, short lead, optional quoted block, one primary button, plain footer; HTML and a text twin from the same
   input; RTL for Hebrew, LTR for English; everything escaped; https links only (the site's own origin may be http
   in dev). Subjects name the site and the event: `[yotamfromm.dev] <event>: <title>` (e.g.
   `[yotamfromm.dev] תגובה חדשה: המחיר האמיתי של וייב קודינג`). No marketing words. The weekly digest broadcast moves
   to the same layout. The hard-coded English owner subjects (`New comment on …`, `Site contact: …`) become
   Hebrew in the same pattern.
3. **Error pages per mode and code.** For each of home, developer, philosopher and together: 404, 403 and 500.
   - Layout as the mockup: the character pose for that mode and code, a code label, the approved title and line,
     and two links that stay inside the section that failed (mode home and its latest post/blog); 500 adds a
     "try again" button (`reset()`).
   - Texts (approved; Hebrew made gender neutral where needed):
     - philosopher — 404 "מה שאיננו, אי אפשר לדבר עליו" / "פרמנידס היה מרוצה: העמוד הזה איננו. דיוגנס עוד מחפש
       אותו עם פנס." 403 "״אל ייכנס לכאן מי שאינו יודע גיאומטריה״, היה כתוב בשער האקדמיה של אפלטון. כאן כתוב משהו
       דומה." 500 "סוקרטס ידע שאינו יודע. ברגע זה, גם השרת שלנו."
     - together — 404 "חיפשנו בכל הש״ס ובכל ה־repo" / "אפילו הסוכן ענה ״אני לא בטוח״. העמוד הזה לא נמצא, לא בבית
       המדרש ולא בשרת." 403 "״במופלא ממך אל תדרוש״. העמוד הזה שמור למי שיש לו הרשאה." 500 "גם הסוכן הכי טוב
       לפעמים נופל. ננסה שוב בעוד רגע."
     - developer (English) — 404 "git log --all has no trace of this page" / "Maybe it was rebased out of history.
       Or it never existed. Both are valid states." 403 "Permission denied (publickey). Nice try, though." 500 "It
       works on my machine. Retrying usually helps."
     - home — uses the base character and neutral lines (builder writes them in the same spirit; Yotam reviews).
   - Images: 12 new poses through `scripts/images/character.mjs` (prompts in `content/character.md`), Codex on the
     dev server, base pose as reference: `<mode>-404` confused, `<mode>-403` blocking the way, `<mode>-500` sick,
     for home, developer, philosopher and together, plus `admin-403` (13 in all). Same style guide; ≤ 200 KB each. Yotam approves the poses.
   - Routing: per route group `not-found.tsx`, `error.tsx` (client, with `reset`), `forbidden.tsx`;
     `global-not-found.tsx` and a `global-error.tsx` (its own html/body and token CSS). Real status codes
     (404, 403, 500).
   - **Public 403 (Yotam, 2026-11-03: option 1):** the public 403 pages exist for every mode but nothing public
     triggers them yet; drafts stay 404. A test-only trigger proves each renders with status 403.
   - **Admin 403 (Yotam: "make it shown at admin page - it should have its own design"):** the admin's existing
     403 (a signed-in user who is not on the allowlist; `admin/forbidden.tsx` → `AdminBlocked`) gets the new design
     in the admin palette: a 13th pose, `admin-403`, the character blocking the door, a line in the same spirit
     (builder drafts, Yotam reviews), and a sign-out / back-to-site action. The admin 404 stays as it is.
4. **Cover layout, option B.** On ≥ 64rem the opener is two equal columns: cover on one side, title, date and
   summary (or abstract) on the other; nothing stays empty, with or without an abstract. Below 64rem it stacks
   (cover, then text) as today. Applies to the Reader (philosopher), TogetherPost and ItemPage openers.
5. **Body media.** In an item's markdown body:
   - `![caption](/media/<slug>/x.webp)` → `<figure>` with the image (lazy, async decode, intrinsic ratio kept) and
     a `<figcaption>` from the alt text when it is not empty.
   - `![caption](/media/<slug>/x.mp4|webm)` → `<figure><video controls preload="metadata" playsinline>`.
   - A YouTube URL alone on its line → a `youtube-nocookie.com` embed iframe (16:9, lazy, title from the caption
     or "YouTube").
   - Media written above the thesis paragraph (the first paragraph) is moved to directly after it at render time;
     with no media nothing renders. Files live in `public/media/<slug>/`.
   - CSP (report-only today) gains `media-src 'self'` and `frame-src https://www.youtube-nocookie.com`.
6. **Gender-neutral interface Hebrew.** Every Hebrew string in `messages/he.json`, the error pages, comments UI
   and all mail addresses the reader without gender (plural, infinitive or impersonal: "להשיב", "שלחו", "אפשר
   לנסות שוב"). Posts and articles are not touched.

## Non-goals

- The admin radar, admin home, GA4 changes or anything else from `feat/admin-radar`.
- Comment voting, sorting, editing, or replies in developer mode.
- Uploading media through admin (files are added to `public/media/<slug>/` by hand or by Claude).
- Changing post bodies for gender.

## Anti-goals

- Merging the radar branch, or porting its non-comment/mail files.
- Reply mail to anyone who did not confirm; any mail that looks like marketing.
- A media placeholder when an item has no media.
- Error pages that leave the reader's section (a philosopher 404 that points to the developer blog).

## Constraints

- Next 16.4.2 (`globalNotFound`, `authInterrupts` already on), trailing slashes, route groups per mode, PGlite
  locally and Neon in production; migrations must be additive and idempotent (existing rows get `parent_id NULL`).
- Tokens from `DESIGN.md` / `src/styles/tokens.css`; `check-tokens.mjs` and `check-messages.mjs` must pass; every
  new he.json key has its en.json twin where the scope requires.
- Pre-push hook: prebuild checks plus label/message tests. Full unit suite stays green (run with `--maxWorkers=3`).
- Builds, Playwright and Codex image generation run on the dev server, not the 16 GB Mac (Guidebook).
- No push, merge or deploy without Yotam's go-ahead.

## Calls made after the builder check (Claude's, for Yotam to check while reading)

- **Reply mail recipient:** the author of the comment being answered. A flattened depth-4 reply stores both
  `parent_id` (where it sits) and `reply_to_id` (whom it answers); the mail goes to `reply_to_id`'s author.
- **Opt-in:** per comment (the box ticked on that comment). An address is confirmed once (a confirmed-address table
  keyed by a hash of the address); later opt-ins from a confirmed address need no new confirm. The confirm mail is
  sent at comment time and never blocks the comment. Every reply mail has "stop for this comment" and "stop all".
  Confirm links last 7 days; at most 3 confirm mails per address per day.
- **Removed or self-deleted comments:** with replies, they keep their place as "התגובה הוסרה" with the name and body
  blanked; without replies, they disappear. "+N more" counts only visible comments.
- **Body media:** in every mode, including developer; the anchor is always the first paragraph of the body. The
  path need not match the item's slug but must be under `/media/`.
- **Poses before approval:** the error pages ship with the mode's existing pose as a fallback; the 12 new poses are
  a separate, gated step (Yotam approves) and switch in by file name.
- **Rate limit:** replies and top-level comments share the one bucket (3 / 10 min).
- **Author badge:** a stored `is_author` flag set at insert from the admin session.
- **Drafts and unpublished slugs stay 404** (no hint that a page exists).

## Left to the builder

- Exact component split, store method names, and how much of the radar code to reuse (port and re-review; do not
  trust its tests).
- The home-mode error texts (draft for Yotam's review).
- Confirm-token TTL (radar used 7 days) and the per-address confirm cap.
