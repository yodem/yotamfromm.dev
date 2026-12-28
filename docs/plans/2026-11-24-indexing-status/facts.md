# Facts for the indexing-status feature (read-only survey, 2026-11-24)

Paths are relative to /home/user/dev/wt/ys-indexing. Line numbers are from this worktree.

## 1. How a post becomes published

- Items are markdown files at `web/content/items/<mode>/<slug>.md` (modes: developer, philosopher, together). Store path helper: `web/src/lib/content-store/index.ts:61`. Loader: `readMode` in `web/src/lib/items.ts:52-69` (gray-matter + zod `ContentItem`; a malformed file or an unregistered tag throws and fails the build).
- Flags: `status: "draft" | "published"` in `web/src/lib/schema.ts:26`; `hidden?: boolean` in `schema.ts:37-38` (owner-hidden: 404, off every list). `publishedAt` is YYYY-MM-DD (`schema.ts:14,27`); `updatedAt` is optional.
- `getPublished()` is `web/src/lib/items.ts:84`: `status === "published"` and `!hidden`. It is "the one entry point for pages, RSS, sitemap, search and the digest" (`items.ts:83`).
- CMS save route: `web/src/app/api/admin/entries/route.ts:19-54` (POST). "Publish" is a save with `draft.status === "published"` (doc comment at route.ts:13-18).
  - The flow is `editorWrite` guard, then `saveEntry` (`web/src/lib/cms/editor/save.ts:~160-226`), then `flushStore` (route.ts:49), which sends everything buffered as ONE commit (`content(admin): <intent> <mode>/<slug>`), then `revalidatePath("/", "layout")` (route.ts:44; also `save.ts:225` `deps.revalidate()`).
  - A publish runs the safety gate first (`save.ts:191-196`, patterns from `web/scripts/safety-patterns.txt`).
  - Other write paths: the older form route `web/src/app/api/admin/items/route.ts` (flush at :90, revalidate at :92) and bulk publish/unpublish/trash `web/src/app/api/admin/cms/bulk/route.ts` (flush :74, revalidate :82; logic `web/src/lib/cms/bulk.ts`, publish at ~:198).
  - Any "on publish" hook must cover all three routes. The shared choke point is `flushStore` in `web/src/lib/cms/editor/flush.ts:8` (returns `commit.sha`), or a hook per route.
- The content store is chosen in `web/src/lib/content-store/index.ts:33-45`. On Vercel with `CONTENT_GITHUB_TOKEN` and `CONTENT_GITHUB_REPO` set, it is the GitHub store: one commit per admin action, written to the repo. Locally and under `E2E_STUB` it writes files.
- Publishing is therefore a deploy, not a runtime write to the live site. Per `docs/setup/publishing.md:1-14`, an admin save becomes one commit on `main`, Vercel rebuilds, and it is "live in about 1-2 minutes".
  - Content is read at build or prerender time (`items.ts:3-4`: synchronous loader, "runs only while Next prerenders"). `revalidatePath` only matters for the local stub (`web/src/lib/revalidate.ts:1-4`).
  - **Race:** a hook fired inside the save route runs BEFORE the new deployment is live. IndexNow would tell Bing to fetch a URL that is still 404 or stale. The hook has to fire after the deploy: a Vercel deployment-succeeded webhook or deploy hook, a delay, or a daily job that diffs the sitemap. Hook candidates:
    - (a) the admin route plus a delayed or queued ping;
    - (b) a Vercel "deployment.succeeded" webhook, a new route (needs a secret);
    - (c) the daily cron submits every URL whose `lastmod` changed since the last submit (stateless alternative: submit all URLs daily, IndexNow allows up to 10,000 per POST).
- Git pipeline: `content-runs/<slug>/` holds working files (idea, outline, draft.md, meta.json, ...). It produces drafts only. `docs/setup/dev-server.md:~68`: "No push, no deploy, no publish. Drafts stay drafts until you click publish in /admin". The weekly job runs on a dev-server systemd timer, Mon and Thu 07:00 Asia/Jerusalem (`ops/dev-server/yotam-site-weekly.timer:1-8`, the service runs `node web/scripts/content/weekly/weekly.mjs run --stage auto --trigger schedule` at `yotam-site-weekly.service:17`). It reports to the site through the signed webhook `web/src/app/api/pipeline/webhook/route.ts`. Publishing from local git (edit file, commit, push) also works (`publishing.md:"Local development"`) and triggers a Vercel build with no admin route involved, so a hook in the admin routes misses it.
- No `.github/` directory exists (no GitHub Actions).

## 2. Sitemap and listing public post URLs

- `web/src/app/sitemap.ts:1-30`: `dynamic = "force-static"` (`:6`), so it is built at deploy time. It maps `publicRoutes()` to `{ url: siteUrl()+path, lastModified, images }`. Item `lastModified` = `itemModified(item)` (`:21`), which is `web/src/lib/seo/routes.ts:12` (`updatedAt ?? publishedAt`, date only). Non-item pages get no lastmod unless `listModified()` (`seo/routes.ts:15`) has one.
- `web/src/lib/routes.ts`: `publicRoutes()` (`:~48-72`) is derived only from `getPublished()` plus static routes, series, how-i-work, category and tag pages. `itemPath({mode,type,slug})` is at `:16-20`:
  - developer project: `/developer/projects/<slug>/`
  - developer other: `/developer/blog/<slug>/`
  - together: `/together/posts/<slug>/`
  - philosopher article: `/philosopher/articles/<slug>/`
  - philosopher other: `/philosopher/posts/<slug>/`
  - All end with a slash (`trailingSlash: true`, `web/next.config.ts:~64`).
- To list public POST URLs in code: `getPublished().map(i => siteUrl() + itemPath(i))` (`siteUrl` is `web/src/lib/site.ts:~37`; it reads `SITE_URL`, else `https://${VERCEL_URL}`, else the placeholder `https://yotamfromm.example`). Without `SITE_URL`, the placeholder is used, so a cron must require `SITE_URL`. The production domain is `https://yotamfromm.dev` (`docs/setup/search-console.md:6`).
- `getPublished()` reads `content/items` via `contentDir()` (`web/src/lib/content.ts:12`). A serverless route needs `outputFileTracingIncludes` for `./content/items/**` and `./content/tags.json`, exactly like `/api/cron/digest` (`web/next.config.ts:~60`). A new cron route MUST be added there, or the list is empty on Vercel.
- robots: `web/src/app/robots.ts` disallows `/admin`, `/api`, `/preview-media` (`web/src/lib/seo/config.ts:25`).

## 3. Existing scheduled jobs and auth

- `web/vercel.json:1-11`: one cron, `{ path: "/api/cron/digest/", schedule: "0 5 * * 0" }` (Sundays 05:00 UTC), region fra1. New crons are added to the same `crons` array (paths end in `/`).
- `web/src/app/api/cron/digest/route.ts:1-45`: GET, `dynamic = "force-dynamic"`.
  - Auth: `Authorization: Bearer $CRON_SECRET`, constant-time compare (`:12-16`).
  - `cronSecret()` is `web/src/lib/newsletter/config.ts:20` (returns null when unset, and the route answers `notConfigured()` 503, `route.ts:20-21`). A wrong secret gives 401 via `json({error:"unauthorized"},401)`.
  - Helpers `json`, `notConfigured`, `unavailable` are from `web/src/lib/http.ts`. A new cron route can copy this authorised() function (it is private to that file, so extract or duplicate it).
- `CRON_SECRET` is already documented: `docs/setup/keys.md:~29`, `docs/setup/vercel.md:26,37-40`.
- Dev-server jobs: `ops/dev-server/` (INSTALL.md, `yotam-site-weekly.{service,timer}`, `yotam-site-weekly-alert.service`, `yotam-site-trigger.service`), systemd user timers, `docs/setup/dev-server.md`. Env file `~/.config/yotam-site/weekly.env` (chmod 600), loaded by `EnvironmentFile=%h/.config/yotam-site/weekly.env`. The dev server has Node 22 via nvm. A dev-server daily job is possible, but the Vercel cron is simpler and the code (siteUrl, getPublished, GA key loading) lives in the app.
- GitHub Actions: none.

## 4. Existing Google auth

- `web/src/lib/analytics/ga4-token.ts:1-46`: the only place that touches Google credentials.
  - `serviceAccountFromEnv()` (`:12-28`) decodes `GA4_SA_KEY_B64` (base64 of the whole JSON key), validates `client_email` and `private_key`, and fixes `\n`.
  - `ga4AccessToken()` (`:31-42`) uses `new GoogleAuth(credentials ? {credentials, scopes:[GA4_SCOPE]} : {scopes:[GA4_SCOPE]})`. With no B64 env, google-auth-library falls back to the file at `GOOGLE_APPLICATION_CREDENTIALS`.
  - Errors are fixed strings that never carry the key. The scope is hard-wired: `GA4_SCOPE = "https://www.googleapis.com/auth/analytics.readonly"` (`web/src/lib/analytics/ga4.ts:11`).
- Reuse for Search Console: the same service-account key CAN be reused. Add the SA email as a user on the GSC property (a Domain property `yotamfromm.dev` is verified, `search-console.md:6-9`), enable the "Google Search Console API" in the same Cloud project, and request scope `https://www.googleapis.com/auth/webmasters.readonly`. The URL Inspection API (`POST https://searchconsole.googleapis.com/v1/urlInspection/index:inspect`, body `{inspectionUrl, siteUrl: "sc-domain:yotamfromm.dev", languageCode}`) works with that scope.
  - It needs a second function or a scope parameter: `ga4AccessToken` fixes the scope, so add something like `googleAccessToken(scope)` in ga4-token.ts. The existing `serviceAccountFromEnv` and the BAD_KEY message are GA4-named (`ga4: GA4_SA_KEY_B64 ...`). The key env name stays `GA4_SA_KEY_B64`.
  - Domain property: `siteUrl` must be `sc-domain:yotamfromm.dev`, not `https://...`. A URL-prefix property would use `https://yotamfromm.dev/`. Make it configurable (new env e.g. `GSC_SITE_URL`; the env-example test requires every env var the code reads to be listed in `web/.env.example`, `web/tests/unit/env-example.test.ts:1-12`, which also rejects values).
  - Limits to design for: the URL Inspection API quota is about 2,000 queries/day/property and 600/min. Execution time on Vercel (the number of posts times about 1s each) can need batching or a Fluid/maxDuration setting. Check the repo's post count (`ls web/content/items/*`).
  - Docs for the Data API setup: `docs/setup/ga4.md:30-58` (create SA, no project roles, JSON key, add as Viewer on the GA4 property). The `ga4-smoke.mjs` script is `web/scripts/ga4-smoke.mjs`; the smoke-test table is `ga4.md:~60-68`.
  - Key placement: Vercel `GA4_SA_KEY_B64` is set on **production only** (`ga4.md:~52`). A cron runs on production, so that is fine. On the dev server, `GOOGLE_APPLICATION_CREDENTIALS=$HOME/.config/yotam-site/ga4-reader.json`.
  - Existing tests for the key loader: `web/tests/unit/ga4-token.test.ts` (generates an RSA key per run, no PEM committed) and `ga4-token-mocked.test.ts`.

## 5. Admin reporting and notification

- Admin analytics page: `web/src/app/admin/analytics/page.tsx:1-47`. A server component, `dynamic = "force-dynamic"`, `runtime = "nodejs"`, `adminPage("/admin/analytics/")` gate, `AdminNav current="analytics"` (`web/src/components/admin/AdminNav.tsx:132`), sections from `web/src/components/admin/analytics/AnalyticsSections`, Hebrew copy via `heT("admin.analytics")` (`web/src/i18n/he`). A page that adds an indexing section needs new copy keys; the build runs `check-messages.mjs` (`web/package.json:9`).
- JSON endpoint pattern: `web/src/app/api/admin/analytics/summary/route.ts:1-30` (`requireAdminApi()`, `json(...)`, `unavailable()`).
- Report loader: `web/src/lib/analytics/report.ts` (independent sources, each failing alone, stub fixtures when unconfigured). Pattern to copy for GSC: a stub when unconfigured, so tests and previews work.
- Persistence: the report DB layer is `web/src/lib/analytics/db.ts` (Neon via `DATABASE_URL`, PGlite under E2E_STUB). The latest inspection results could be stored there, such as `url_index_status`, so the admin page can show the last run. No table exists yet (the project's tables are created in the store modules, see `web/src/lib/comments/store`).
- Email: `web/src/lib/notify.ts:1-20` `sendMail({subject,text,html?,replyTo?})` goes to the owner through the mail seam `getMailer()` (`web/src/lib/email.ts`; Resend when `RESEND_API_KEY` is set, in-memory stub with E2E_STUB, else null so it returns false). The recipient is `ownerEmail()` (`OWNER_EMAIL`, else the contact address). `renderMail` and `mailSubject` (`web/src/lib/mail/layout.ts`) give the shared Hebrew layout with blocks (quote, links, primary button); `newCommentEmail` in notify.ts:~30-50 is the template to copy. Pipeline mails use `PIPELINE_NOTIFY_TO` (`web/src/app/api/pipeline/webhook/route.ts:34`; `dev-server.md:~60`). Mail test mode: only `OWNER_EMAIL` receives real mail (`docs/setup/resend.md`).
- The digest sender (`web/src/lib/newsletter/sender.ts`, `digest.ts`) is for subscribers and is NOT the right channel for an owner report. Use `sendMail`.

## 6. Static files, .txt routing, IndexNow key file

- `web/public/` holds only: apple-touch-icon.png, icon-32.png, icon.svg, icons/, media/, og/. There is no robots.txt or key file. `/llms.txt`, `/llms-full.txt` and `/robots.txt` come from `web/src/app/llms.txt/route.ts` (`web/src/app/llms.txt/route.ts:1`), `web/src/app/llms-full.txt` and `robots.ts`.
- `web/src/proxy.ts:12`: `REAL_TXT = new Set(["/llms.txt", "/llms-full.txt", "/robots.txt"])`. At `:15-23` any pathname ending `.txt`, not in REAL_TXT and not under `/api/`, is rewritten to `/api/md/<path>/?as=txt` (the plain-text twin of a page). The matcher at `:55-62` includes `"/:path*.txt"` (the first matcher entry excludes dotted paths, but the `.txt` entry adds them back).
- **Yes, a public `/<key>.txt` WOULD be shadowed.** The proxy runs before Next serves public/ static files, so `/<key>.txt` is rewritten to `/api/md/<key>/?as=txt` and answers 404 or an error page instead of the key. Fix: make the proxy skip it (add the path to `REAL_TXT`, or a pattern or env-derived check, `INDEXNOW_KEY` read at request time), or serve the key from a route handler (like `llms.txt/route.ts`) or a rewrite in `next.config.ts` `rewrites()` (the existing one is only `{source:"/:path*.md", destination:"/api/md/:path*"}`, `web/next.config.ts:~78`). A static `web/public/<key>.txt` plus the REAL_TXT entry is the simplest, since the IndexNow key is public by design. The key file must contain exactly the key as its body. An alternative is a `keyLocation` parameter, but it must be on the same host, in a path covering the submitted URLs, so root is best. A key in an env var avoids committing it, but then it needs a route handler, not a static file.
- The `.md` twin: `next.config.ts` rewrite `/:path*.md` to `/api/md/:path*`; the proxy does not rewrite `.md` (a config rewrite does). The `/api/md` route is `web/src/app/api/md/[...path]/`, the twin library `web/src/lib/agents/twin.ts` (`TWIN_FORMAT_HEADER`, `textPath`).
- Headers: `/api/*` gets `Cache-Control: no-store` (`next.config.ts:~85`); `/admin/*` is noindex. Static public files get the global security headers (`/:path*`).
- Note: `web/src/app/api/[...rest]/route.ts` and `admin/[...rest]` are catch-alls (404 JSON). A new `/api/cron/indexing/` route is more specific, so it takes precedence.

## 7. Tests

- Vitest: `web/vitest.config.ts:1-14`. Includes `tests/unit/**/*.test.ts(x)`, environment node, alias `@` to `src`, `env: { ALLOW_MISSING_TAG_REGISTRY: "1" }`. Commands (run in `web/`): `npm test` (= `vitest run`, `web/package.json:13`), `npm run test:e2e` (Playwright), `npm run build` (runs the prebuild checks). `CLAUDE.md:5` says tests are `npm test` and `npm run test:e2e` in `web/`. The dev-server doc (`docs/setup/dev-server.md:~10-20`) says always pass `--no-file-parallelism` to vitest on the shared server, and that the Mac runs only `tsc` and small single files (`scripts/remote.sh <worktree> 'cd web && npx vitest run --no-file-parallelism'`).
- Unit tests live in `web/tests/unit/` (about 100+ files, flat). Other dirs: `tests/e2e` (Playwright specs, e.g. admin.spec.ts), `tests/layout`, `tests/drift`.
- API route unit-test pattern: `web/tests/unit/digest-cron.test.ts:1-50`. It:
  - uses `vi.mock("@/lib/items", () => ({ getPublished: () => published }))`;
  - resets modules in `beforeEach` (`vi.resetModules()`) and stubs env with `vi.stubEnv("E2E_STUB","1")`, `VERCEL=""`, `CRON_SECRET`, `RESEND_API_KEY=""`, `DATABASE_URL=""`;
  - blocks the network with `vi.stubGlobal("fetch", vi.fn(() => Promise.reject(...)))`;
  - builds `new Request("http://localhost/api/cron/digest/", { headers: { authorization } })`;
  - imports the route dynamically (`await import(...)`), then asserts 401 (wrong or no bearer), 503 (no `CRON_SECRET`), 200.
  - Other route-test examples: `admin-entries-github-commit.test.ts`, `admin-items-route-failures.test.ts`, `comments-route.test.ts`, `contact-route.test.ts`.
- Stub switch: `isStubEnabled()` is `web/src/lib/config.ts:7-10`: `E2E_STUB === "1" && !VERCEL`. Playwright runs a stub server with a scratch copy of content (`web/playwright.config.ts:8-20,103`). The GA4 side follows the "fetchFn / token as arguments" style (`ga4.ts:1-6`) so tests run on fixtures with no network. Do the same for IndexNow and URL Inspection (inject `fetchFn`, `token`).
- `web/tests/unit/env-example.test.ts` fails if the code reads an env var not listed in `web/.env.example` (and rejects values there). Any new var (`INDEXNOW_KEY`, `GSC_SITE_URL`, ...) must be added with an empty value.
- `web/tests/unit/ga4-token.test.ts:1-30`: key-loader test style (per-run RSA key, `serviceAccountFromEnv(asEnv({...}))`).
- Config check: the Next build also type-checks; run `npx tsc --noEmit` in `web/`. `web/next.config.ts` `outputFileTracingIncludes` needs an entry for each new route that reads `content/items` (see item 2).

## 8. docs/setup/search-console.md and keys.md

- `docs/setup/search-console.md` (state as of 2026-10-28):
  - Domain property `yotamfromm.dev`, verified by DNS TXT (`:6-9`); keep the record or it un-verifies.
  - Sitemap `https://yotamfromm.dev/sitemap.xml` submitted 2026-10-28 (`:10-14`). Item lastmod is the content's own date.
  - Linked to GA4 property <property number> (`:15`).
  - `:16` says "Check Pages after a few days: every public URL indexed". This is currently a manual step, which the new daily job would automate.
  - `:17` Bing Webmaster Tools import from Search Console is listed as a to-do (IndexNow needs Bing Webmaster ownership or just a hosted key; no account needed for IndexNow itself).
  - `:23-33` crawler policy: `AI_TRAINING`, always-allowed search bots (Googlebot, Bingbot, ...). `:35-39` after-deploy checks (CDN or firewall must not block bots; `/robots.txt` live). A Vercel firewall or bot-protection block on Googlebot is one candidate cause of "Googlebot never fetched a post in 7 days"; worth checking alongside the new feature.
  - No mention of a service account for Search Console or of IndexNow yet.
- `docs/setup/keys.md:10-37`: table of every key (name, what, where, guide). Rules: values are typed by Yotam; agents never see keys; every var must be named in `web/.env.example` (test enforced). New rows needed: `INDEXNOW_KEY`, the GSC site property var, and a note that the existing `GA4_SA_KEY_B64` / `GOOGLE_APPLICATION_CREDENTIALS` service account is reused (it must be added as a user on the GSC property). `CRON_SECRET` row at `keys.md:~29` already covers the new cron. Rotate rule: `vercel env rm` then `vercel env add`, redeploy, then revoke the old key.
- `docs/setup/vercel.md:37-40`: cron section; `CRON_SECRET` must exist before the first run; schedule is visible in Project, Settings, Cron Jobs.

## Gotchas to carry into the plan

1. IndexNow on admin save fires before the deploy is live (item 1). Pick a post-deploy trigger.
2. Local git pushes and the GitHub-commit pipeline publish without any admin route (item 1).
3. A static `/<key>.txt` is rewritten by the proxy unless exempted (item 6).
4. A new Vercel cron route needs `outputFileTracingIncludes` for content (item 2) and a `vercel.json` crons entry with a trailing slash (item 3).
5. The SA key lives only in production env (`ga4.md`); the cron runs in production, fine.
6. `siteUrl()` falls back to a placeholder when `SITE_URL` is unset; fail closed in the new jobs.
7. GSC property is a Domain property (`sc-domain:yotamfromm.dev`), and the SA must be added as a user there (Restricted is enough for inspection; GSC "Full/Restricted" user, not GA4 Viewer).
8. Hidden posts (`hidden: true`) and drafts are excluded from `getPublished()`, so they are not submitted or inspected, as wanted.
9. Hebrew admin copy and `check-messages.mjs` (prebuild) apply to any new admin UI text.
10. URL Inspection quota is about 2,000/day/property, so a daily check of every post is fine at this scale.
