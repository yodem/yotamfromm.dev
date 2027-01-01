# interface-v3 (integrated 2026-10-23, branch `site/v3-integration`)

This was the contract between the overnight branches. It now describes the merged result: Phase 1 (`site/v3`),
Phase 2 (`site/v3-content`), Phase 3 (`site/v3-engagement`) and Phase 4 (`site/v3-ai`). A change to anything in it
goes through its owner below.

## Content contract (Phase 1 owns the schema)
- `web/src/lib/schema.ts`: the `ContentItem` zod schema, `MODES` (`developer`, `together`, `philosopher`), `TYPES`
  (`post`, `article`, `study`, `project`), `IMAGE_PROVIDERS`, `SOURCE_KINDS`, `Item`.
- Dates: `publishedAt` (required) and `updatedAt` drive feeds, digest, sitemap and metadata. `createdAt` (optional,
  quoted `YYYY-MM-DD`; falls back to `publishedAt`) orders every list and is the date on cards; `createdApprox: true`
  marks an estimate, shown as month and year (ADR 0007).
- `web/src/lib/items.ts`: `getItems`, `getPublished`, `getItem`. **`getPublished()` is the only entry point for
  every public output**: RSS (`lib/rss.ts`), the sitemap (`lib/routes.ts publicRoutes`), and the weekly digest (`api/cron/digest`, `api/admin/newsletter`). It never returns a draft,
  with or without any flag.
- `web/src/lib/preview.ts`: `previewDrafts()` and `pageItems()`. Pages read items only through `lib/content.ts`
  (and the home doors), which use `pageItems()`: published items, plus drafts **only** when `PREVIEW_DRAFTS=1` and
  `VERCEL` is unset (the local draft preview). Drafts there carry `DraftTag` ("טיוטה — לא פורסם") in lists and
  `DraftBanner` on their page.
- Content: `web/content/items/<mode>/<slug>.md`, Hebrew (`lang: he`). Imported items are `status: draft` with a
  `source`. Phase 1's migrated items have `source.kind: manual`.
- `image` on an item: `{ src: "/media/<slug>/cover.webp", alt (Hebrew, describes the picture), prompt, provider }`.

## Routes (Phase 1)
`/`, `/developer/`, `/developer/writing/`, `/developer/writing/<slug>/`, `/developer/projects/`,
`/developer/projects/<slug>/`, `/developer/cv/`, `/together/`, `/together/posts/`, `/together/posts/<slug>/`,
`/together/series/`, `/together/series/<slug>/`, `/philosopher/`, `/philosopher/blog/`,
`/philosopher/posts/<slug>/` (posts and study notes), `/philosopher/articles/`, `/philosopher/articles/<slug>/`,
`/philosopher/series/`, `/philosopher/series/<slug>/`, `/philosopher/category/<slug>/`, `/tags/<tag>/`, `/about/`, `/contact/`,
`/privacy/`, `/rss/<all|developer|together|philosopher>.xml`, `/sitemap.xml`, `/admin/**`, `/api/**`, and
`/preview-media/<slug>/` (staged covers, local preview only; a 404 everywhere else).
- One route helper: `lib/routes.ts itemPath(item)`.
- `lib/modes.ts`: `counterpart(path, to)` maps a page to the same section in another mode; `SCENE_OF` maps each
  mode to its scene (`home`, `dev`, `together`, `phil`); `<html data-scene>` comes from it.
- Item routes are prerendered from the page items (`dynamicParams = false`). The editor's saves refresh built pages
  through `revalidatePath`; a slug created after the build is served after the next build.

## Components and slots (Phase 1 places, other phases deliver)
- `components/slots/CommentsSlot({ item })`: end of together and philosopher posts and articles (not developer,
  not when `item.comments` is false). Renders Phase 3's client `components/engagement/CommentsSlot({ mode, slug,
  heading })`, which first HEADs the page and only calls `/api/comments/` when the proxy sent `x-comments: 1`.
- `components/slots/SubscribeSlot({ place, returnTo })`: the one newsletter, "הניוזלטר של יותם". Renders Phase
  3's `SubscribeForm` plus the four no-JS outcome notes `#subscribe-{sent|invalid|rate-limited|unavailable}`.
- `components/slots/ImageSlot({ item, priority?, reveal?, className? })`: a 16:9 box (`--image-ratio`). The file
  comes from `lib/images/staged.ts coverUrl()`: `public/media/<slug>/cover.webp` when it exists; in the local preview
  only, the staged cover via `/preview-media/<slug>/`; otherwise the folio placeholder.
- Site search (2027-01-01, ADR 0008): `/search/` and `/developer/search/` (noindex, not in the sitemap), a header link
  from 64rem, a field in the phone menu and Ctrl or Cmd and K. It runs in the browser over `/search-index/*.json`; no query
  is sent or logged. The words stay in `history.state`, not in the address; GA4 is off there. `lib/search/normalize.ts` serves it and the CMS's own list and media search.
- `components/ui/DraftTag`, `components/ui/DraftBanner`: preview-only marks.
- Home (2026-12-23): `components/home/HomeHero`, then `HomeModes` (one section per mode). The mode homes and indexes open with
  `components/scene/SceneHead`. The guide character: `components/guide/Guide.tsx` (`GuideHint`, `ModeFigure`),
  `character-manifest.ts`, `public/media/character/{base,together,developer,philosopher,hint}.webp`, written by
  `scripts/images/character.mjs` from the style sheet `content/character.md`. The r3 `me-<side>.webp` photos of
  Yotam are retired (G19); `scripts/images/hero-from-photos.mjs` stays unused.

## Phase 2: content, labels
Owns `web/content/items/**` (except the `image` line), `cv-facts.json`, `areas.json`, `labels.proposed.json`
(proposals only, not applied), `import-report.md`, `web/scripts/import/**` (the importer keeps an existing `image`
line on a re-run), `web/src/lib/search/normalize.ts` (CMS and site search).

## Phase 3: engagement and admin
Owns `web/src/lib/{comments,newsletter}/**`, `email.ts`, `contact.ts`, `notify.ts`, `admin-guard.ts`, `editor.ts`
(the v3 items editor; the v1 post editor is retired), `web/src/auth.ts`, `web/src/app/api/**`,
`web/src/app/admin/**`, `web/src/components/{admin,engagement}/**`, `web/vercel.json`, and the tests
`web/tests/unit/{comments,newsletter,contact,admin,digest}*.test.{ts,tsx}`, `web/tests/e2e/{admin,comments,publish}*.spec.ts`.
- Admin: signed out → redirect to sign-in (pages) / 401 (APIs); signed in but not `ADMIN_GITHUB_ID` → HTTP 403
  (`forbidden()` with `experimental.authInterrupts`; `app/admin/forbidden.tsx`); not configured → notice / 503.
  `<html lang="he" dir="rtl">` everywhere under `/admin`.
- Editor: `/admin/content/` and `/admin/content/item/?mode=&slug=`, local mode only (`E2E_STUB=1` or `next dev`,
  never Vercel). Saving with status published promotes the item's staged cover to `public/media` (`syncCover`);
  back to draft withdraws the public copy. Keystatic was rejected (hard-coded `/keystatic` paths).
- Contact no-JS post → `303 /contact/?sent=1#contact-sent` or `/contact/?error=<outcome>#contact-<outcome>`.
- The stub mailer's outbox is listed on `/admin/newsletter/` on stub runs only.

### Neon tables (Phase 3)
`comments` (mode + post_slug, author_email never returned, soft delete with removed_by/at/reason),
`subscribers`, `subscriber_tokens` (hashed, 48 h), `newsletter_settings` (pause), `digest_runs` (one per ISO
week, `lease_until`), `digest_deliveries` (week, subscriber_id, delivered_at; PK(week, subscriber_id)). PGlite
stands in under `E2E_STUB=1`.

## Phase 4: AI content and images
Owns `.claude/skills/content/**`, `voice/**`, `content/image-style.md`, `web/scripts/images/**`,
`web/scripts/content/**`, `web/src/lib/images/**`, `web/public/media/**`, `web/content/images.proposed.json`,
`web/tests/unit/{images,pipeline}*.test.ts`.
- **Staging rule:** covers are generated into `web/scripts/images/proposed/<slug>/cover.webp` with
  `cover.prompt.txt`, never under `public/`. A cover reaches `public/media/<slug>/` only when its item is
  published (`regenerate.mjs promote <mode> <slug>`, or the editor's publish). Prompts are never shown on the site, but they are in the public repo.
- `regenerate.mjs <mode> <slug> | all [--force] | promote <mode> <slug>`; `IMAGE_PROVIDER=codex|gemini|placeholder`.

## Environment
| Var | Used for |
|---|---|
| `PREVIEW_DRAFTS=1` | local draft preview (ignored when `VERCEL` is set) |
| `E2E_STUB=1` | stub sign-in, PGlite, stub mailer (ignored on Vercel) |
| `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `ADMIN_GITHUB_ID` | admin sign-in and allowlist |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `COMMENTS_SSO_ONLY` | the SSO-only comment switch (off) |
| `DATABASE_URL` | Neon (comments, newsletter) |
| `RESEND_API_KEY`, `MAIL_FROM` | mail (contact, confirmations, digests) |
| `CRON_SECRET` | the weekly digest endpoint |
| `NEWSLETTER_SECRET` | unsubscribe-link HMAC (falls back to `AUTH_SECRET`) |
| `SITE_URL` | absolute links (empty = unset) |
| `CONTENT_DIR`, `NEXT_DIST_DIR`, `COVER_STAGING_DIR`, `COVER_PUBLIC_DIR` | tests and local runs |
| `IMAGE_PROVIDER`, `IMAGE_GEMINI_ENABLED`, `CONTENT_DRAFT_PROVIDER`, `CONTENT_GEMINI_ENABLED`, `GEMINI_API_KEY`, `CODEX_BIN` | the AI pipeline (Gemini off) |

## Scripts (web/package.json)
`prebuild` = check-messages + check-tokens; `build`; `test` (vitest);
`test:e2e` (Playwright: bare, phone, desktop, stub); `preview:drafts` (build into `.next-preview`, serve
http://127.0.0.1:4400 with `PREVIEW_DRAFTS=1 E2E_STUB=1 ADMIN_GITHUB_ID=1001`).

## Hard limits
No push, PR, deploy, account or key creation, or email to a real address. Nothing imported or generated is
published by a script; publishing is Yotam's click in the editor plus a commit.
