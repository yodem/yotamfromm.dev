# Plan: threads, mail, error pages, cover, body media, neutral Hebrew (2026-11-03)

Design: `docs/plans/2026-11-03-threads-errors-media-design.md`. Approved by Yotam: "go ahead and implement it
completely, I want it to be published ASAP" (plan approval and publish go-ahead, 2026-11-03).
Base: feat/threads-errors-media @ 24c5840. Execution: subagents on disjoint paths in their own worktrees, merged
by the lead.

## Publish
After Verify and Review pass: merge `feat/threads-errors-media` into `main`, push, confirm the Vercel deploy and the
live pages. Nothing else is published.

## Steps

1. **A · Threads + mail** (sonnet; worktree `~/dev/yotam-site-tem-a`, branch `tem-a`).
   Files: `web/src/lib/comments/**`, `web/src/app/api/comments/**`, `web/src/components/engagement/**`,
   `web/src/lib/mail/**` (new), `web/src/lib/email.ts`, `web/src/lib/notify.ts`, `web/src/lib/newsletter/**`,
   `web/src/app/api/contact/route.ts`, `web/src/lib/pipeline-runs/webhook.ts`, new confirm/stop routes, comment
   and mail keys in `web/messages/{he,en}.json`, their tests.
   Checks: `npx vitest run tests/unit/comments* tests/unit/mail* tests/unit/admin-comments*` passes with >0 tests;
   a new test proves a reply to a depth-4 comment is stored at depth 4 with `reply_to_id` set; a new test proves no
   reply mail goes to an unconfirmed address; `rg -n "New comment on|Site contact:" web/src` prints nothing.
2. **B · Error pages** (sonnet; worktree `~/dev/yotam-site-tem-b`, branch `tem-b`).
   Files: `web/src/app/**/{not-found,error,forbidden,global-error,global-not-found}.tsx`,
   `web/src/components/errors/**` (new), `web/src/components/admin/AdminBlocked.tsx`, error keys in
   `web/messages/{he,en}.json`, `web/content/character.md` (13 pose prompts), a test-only 403 trigger gated off in
   production, tests.
   Checks: unit tests for the error view per mode × code pass (>0 tests); `test -f` for `error.tsx` in each of the
   4 public route groups and `global-error.tsx`; the test trigger returns 404 when `NODE_ENV=production`.
3. **C · Cover B + body media + CSP** (sonnet; worktree `~/dev/yotam-site-tem-c`, branch `tem-c`).
   Files: `web/src/styles/reading.css`, `web/src/components/philosopher/reader.css`, opener markup in
   `Reader.tsx`/`TogetherPost.tsx`/`ItemPage.tsx`, `web/src/lib/markdown.ts` + a new rehype step,
   `web/next.config.ts` (CSP), tests.
   Checks: markdown unit tests: image → figure+figcaption, .mp4 → video, YouTube line → nocookie iframe, media
   above the first paragraph moves after it, a body without media renders unchanged; CSP string contains
   `media-src 'self'` and `frame-src https://www.youtube-nocookie.com`.
4. **D · Merge + neutral Hebrew** (lead, opus). Merge A, B, C into `feat/threads-errors-media`; then make every
   Hebrew interface string in `messages/he.json`, error pages, comments and mail gender neutral.
   Checks: merges clean; `node web/scripts/check-messages.mjs` exits 0; a list of changed keys is shown to Yotam.
5. **E · Poses** (lead, on the dev server via Codex): 13 poses through `scripts/images/character.mjs`; shown to
   Yotam; the error views switch to them by file name. Until approved, the fallback poses ship. `manual`: Yotam
   approves the poses.
6. **Verify + Review + Publish** (lead): full unit suite (`--maxWorkers=3`, >0 tests), `npm run build`,
   `/code-review-x` from the base sha, then the Publish section.
