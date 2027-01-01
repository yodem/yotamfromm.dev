# Facts: creation order and reader sorting (ticket #17)

Paths are under `web/src/` unless they start with `web/`, `docs/`, `scripts/` or `.claude/`.
"CREATED" = should follow creation order. "KEEP" = stays on publishedAt / updatedAt.

## A. Ordering and date display

### The default order (one root)
- `lib/items.ts:80` publishedAt desc, then series.order desc, then slug. CREATED. Everything built on `getItems`/`getPublished`/`pageItems` inherits it.
- The schema strips unknown keys (`lib/schema.ts:16-41`, plain `z.object`), so `createdAt` does not reach `Item` until added there. `docs/interface-v3.md:6-9` says the schema changes only through its owner.

### Second sorts that would override the root
- `components/ui/ItemGridSections.ts:10-15` newestFirst (publishedAt). CREATED. Callers: developer blog `:23`, projects `:22`, developer home `page.tsx:26,41`, together posts `:23`, together home `page.tsx:25`, `components/developer/data.ts` byOutcome (developer home project list: outcome first, then newestFirst). `latest()` and all `*Sections` use it.
- `lib/newsletter/welcome-mail.ts:78-82` a copy of the site comparator ("newest per mode"). Comment says "the site's own order": CREATED, unless the mail should show the latest publication.
- `lib/newsletter/digest.ts:39-40` filters and sorts by publishedAt. KEEP (it is a publication window).
- `components/ui/ItemGrid.tsx:78,87` series card: "latest part" and its date by publishedAt. Decide: CREATED for which part is latest; the shown date follows the card-date decision.
- `lib/agents/dev-series.ts:33` developer series strip order by newest publishedAt. CREATED. Parts use series.order (`:25`).
- `lib/analytics/stub.ts:16` fake view numbers ranked by publishedAt. KEEP (test data).
- `lib/cms/rows.ts:69` admin list date column and default `date desc` sort (`lib/cms/list.ts` listShape) = publishedAt. Owner choice; not reader-facing. `rows.ts:81` dashboard "recent changes" = updatedAt. KEEP.

### Inherits the root order (follows automatically)
- `lib/content.ts:25-70` all page lists: developer, together, philosopher posts and articles, category, tag, mode tag.
- `lib/content.ts:50-56` seriesOf and categoriesOf ("most recently active/used first") = first appearance in the root order. Affects series indexes, home series blocks, philosopher topic list, sitemap/llms label order.
- Philosopher pages never re-sort: `app/(philosopher)/philosopher/blog/page.tsx`, `articles/page.tsx`, `category/[slug]/page.tsx`. Home lead = `leadPiece(modeReading(...))` (`philosopher/page.tsx:28`, `components/philosopher/order.ts:19-27`), so the lead can change.
- Home doors: `components/home/HomeModes.tsx:54` with `components/home/sample.ts:12-17`.
- Next to read: `lib/content.ts:73-81` (series, category, then root order). Backlinks and byMode: `lib/graph.ts:39-62`.
- Cross-mode tag page `app/(home)/tags/[tag]/page.tsx:55` via `components/philosopher/Rows.tsx`.
- Series pages: `lib/content.ts:43-47` and `lib/agents/markdown.ts:163-167` use series.order. Unaffected.
- `lib/agents/markdown.ts:153-310` list twins and llms.txt / llms-full.txt (`app/llms*.txt/route.ts`) use getPublished order. CREATED, so twins match pages.
- `lib/rss.ts:48` item order from getPublished; `rss.ts:39` pubDate = publishedAt. pubDate KEEP. Order would become CREATED unless RSS sorts explicitly (feed readers mostly sort by pubDate).
- `components/admin/dashboard/load.ts:104` and `lib/analytics/report.ts:115` use getPublished for counts. Order not meaningful.

### Dates shown or published (all KEEP unless the owner wants created dates shown)
- Cards: `components/ui/Card.tsx:115` (project: updatedAt || publishedAt). Rows: `components/ItemList.tsx:36`, `components/ui/ItemRow.tsx:50` (exported, no importer found).
- Item pages: `components/ItemPage.tsx:80`, `components/philosopher/Reader.tsx:90`, `components/together/TogetherPost.tsx:83`, `components/developer/read/DevReadPage.tsx:49`. Opener: `components/scene/SceneLead.tsx:28`.
- Metadata `publishedTime/modifiedTime` on the five `[slug]/page.tsx` files; JSON-LD `components/seo/ItemJsonLd.tsx:25-26`. KEEP (SEO).
- Sitemap `app/sitemap.ts` + `lib/seo/routes.ts:12,18-31`; IndexNow `lib/seo/indexnow.ts:18`; indexing cron `app/api/cron/indexing/route.ts:45`. KEEP.
- Agent markdown: `lib/agents/markdown.ts:73` (fallback description), `:94-95`, `:129`, `:237`; `lib/agents/exporter.ts:35`. KEEP.
- Consequence: if lists order by createdAt but cards show publishedAt, visible dates can be out of order. Needs a decision.

## B. Frontmatter writers

| Writer | Unknown field survives? | What createdAt needs |
|---|---|---|
| `lib/editor.ts:81-122` saveItem | Yes (`...old`, `:87-89`) | Set on create (`!exists`). On edit, set nothing. Form is strict (`:31-52`), so no form field |
| `lib/cms/editor/save.ts:129-147` patchExtras | Yes (spreads parsed.data) | nothing |
| `save.ts` draftFromItem/parseDraft, `fields.ts`, `templates.ts:38-62`, `load.ts` | Never carry it; the file merge keeps it | nothing, unless shown read-only (`load.ts` passes updatedAt) |
| `lib/cms/bulk.ts` (publish, unpublish, category, series; `updatedAt` at `:245`) | Yes (`{...l.data}`); trash is a byte move | nothing |
| `app/api/admin/items/route.ts` | Yes (goes through saveItem) | nothing |
| `web/scripts/content/draft-item.ts:54-77` | No: builds a new object | add createdAt to DraftInput and data |
| `web/scripts/content/pipeline.mjs:185-245` write-draft `--overwrite` | No: overwrites with the new build | read the existing file's createdAt and keep it |
| `pipeline.mjs:167` cite-pass `--write` | Yes (parsed.data) | nothing |
| Weekly job `web/scripts/content/weekly/job.ts:329` (meta.json), `:456-463` (write-draft, overwrite if its own draft) | No (via draft-item) | same as above |
| `web/scripts/import/import.ts:279-297` renderItem | No: fixed key list; keeps only `image`, status, publishedAt (`:265-276`). Also drops updatedAt | add createdAt to keptFields and renderItem |
| `.claude/skills/content` (`phases/ideate.md:19-20` meta.json; `phases/draft.md` step 6; `SKILL.md:82`) | via write-draft | add createdAt to meta.json, or let write-draft set it |

- Does the admin set publishedAt on publish? No. The editor publish button only sets status (`components/admin/cms/editor/EntryEditor.tsx:194-196,504`); bulk publish sets status and updatedAt. publishedAt is what the form holds: default = the day the draft was created (`templates.ts:54`), editable (`EntryEditor.tsx:463`). Pipeline drafts: the ideate date.
- The hand-written form must be quoted (`createdAt: "2026-01-01"`): unquoted YAML parses as a Date and fails the string check, as publishedAt would.

## C. The long-list fold and what reordering breaks
- `components/ui/MoreItems.tsx:12-28`: client button. State `shown` starts at 12 (`index-step.ts:2`). A press puts `data-shown` on DOM children `shown..shown+12` by position and focuses the first new link.
- `components/ui/more-items.css:5`: `[data-theme] .card-grid[data-step] > li:nth-child(n + 13):not([data-shown]) { display: none; }`. Positional.
- `components/ui/ItemGrid.tsx:42-65`: server renders all `<li>`; `data-step` and the button only when `moreId` and more than 12 items. Lists with moreId: developer blog and projects, together posts, philosopher blog, articles, category, mode tag pages.
- `components/motion/Stagger.tsx`: a server element with class `stagger`. `styles/motion.css:32-41`: rise-in per `nth-child`, delay capped from the 9th, `backwards` fill.
- `components/motion/view-transition.ts`: only route-level transitions; named elements are the header and mode thumb (`motion.css:25-28`), no per-card names. `withTransition()` (`:45`) could wrap a same-page reorder.

Client-side reorder would have to handle:
- Fold: moved nodes keep `data-shown` while new nodes land in positions over 12. Clear the attributes and reset `shown`.
- Priority image: `ItemGrid.tsx:51` marks the server's first card eager/high (`components/slots/ImageSlot.tsx:28`). Another first card stays lazy; harmless but not fixable before load.
- Motion: delays follow the new positions; re-inserted nodes are likely to replay rise-in (see Not confirmed).
- Hydration: the cards are server components (async translations), so a client wrapper should receive rendered `<li>` children plus sort keys, first render in server order, then reorder by React key. Moving nodes by hand under React risks a later reconcile.
- No-JS: server order stays and all cards show. A control must be hidden without script (pattern: `more-items.css:3-4`, or `cv.css:22,111`).
- Back button: React state is lost on navigation back unless the choice is in the URL (`history.replaceState`) or storage; reading it after mount shows the default order first.
- Series cards (`SeriesGrid`) and series pages (`parts`, an `<ol>`) should stay unsorted.

Server / query-param approach: reading `searchParams` in a page makes it dynamic, losing static prerender. It would work without JS. The static alternative is extra routes per order, which touches `publicRoutes`, sitemap, canonicals and agent twins.

## D. View counts
- `app/api/views/route.ts:23-35`: `GET /api/views/?items=mode/slug,...` returns `{counts}`, 0 for never viewed. No item-existence check, no rate limit on GET.
- `lib/views/validate.ts:6,23-36`: at most 50 keys; extra ones are silently dropped; invalid ones ignored; none valid = 400.
- `components/engagement/ViewCount.tsx:30-46`: the client batches same-tick reads and splits into chunks of 50. `:16,48-62` caches per key for the page load (module-private `known`). `:106` shows nothing for 0.
- No HTTP cache: `lib/http.ts` json() is `no-store`; route is `force-dynamic`.
- Views off: `503 {configured:false}` (`lib/http.ts`), and `src/proxy.ts:37` sends no `x-views: 1`; ViewCount checks that header by HEAD first (`ViewCount.tsx:21-28`) and never calls. Store error: 503 `unavailable`.
- On: `lib/views/config.ts:5-8` (DATABASE_URL and secret, or stub).
- "Most viewed" needs no new endpoint: every list is under 50 today, and more would just be several calls. It needs `read`/`viewsOn` exported (or a shared hook), the option hidden when views are off or the fetch fails, and a tie rule for zeros. Totals are all-time (`item_view_totals`, `lib/views/store.ts:44-49`).
- Tests: `E2E_STUB=1` gives PGlite in memory with views on (`web/playwright.config.ts`); the bare server has views off. The stub publishes only 3 items (`web/tests/e2e/published.ts`), too few to assert an order with today's fixtures. Unit: `web/tests/unit/views-zero.test.tsx` mocks React state; `cards.test.tsx` mocks ViewCount.

## E. Controls, design rules, messages
Reusable:
- Best fit: CV filter chips, `components/cv/CvTimeline.tsx:97-105` (`role="group"` + `aria-pressed` buttons, `role="status"` count, hidden until ready), CSS `styles/cv.css:21-31,103-105,111`. Classes are `cv-` prefixed and loaded only with the CV.
- `.btn` (`styles/base.css:117-128`), `.chip` (`base.css:132-137`, not interactive).
- Native `<select>` is already styled globally (`base.css:141-144`, focus `:69-71`).
- Admin `components/admin/cms/list/ListControls.tsx` is only select-all and bulk-bar behaviour; the admin sort is GET params (`lib/cms/list.ts`). `components/ModeToggle.tsx` is a navigation link group, tied to modes. Not good bases.

Rules (`DESIGN.md`; `web/DESIGN.md` holds only the token block, byte-identical, checked by check-tokens):
- `:4-5` "Nothing in the build may use a colour, face, size or duration that this file does not define."
- `:146-147` "Every button is the same pill (`--r-button`), in every scene; the shell's controls stay `--r-control` (pill)."
- `:143-144` "fields `--r-input` 14px"; `:247` `--tap: 2.75rem;`; `:161` "focus stays the ring."
- `:32` "**One card recipe**, uniform inside a grid: the cover, type and date, title, two lines."
- `:35` "**Long indexes** open with 12 cards and a "show more" button; without script every card shows."
- `:170-173` "list stagger `--stagger` 50ms per item, total capped at `--stagger-max` 400ms" and "**Transforms and opacity only.** Text never rests below full opacity, and no entrance hides text"
- `:181` "Content is visible by default; `prefers-reduced-motion: reduce` removes motion and keeps every state readable."
- `:184` "No eyebrow/kicker labels above headings."

Messages: `content` exists in both `web/messages/en.json` and `he.json` (it already holds `more`, `empty`), so e.g. `content.sort.*`. en.json is partial (`_scope`); `web/scripts/check-messages.mjs` requires every he key inside its scope and no extra key. Developer pages render in `en`, together and philosopher in `he`. A client control needs labels passed as props (as `MoreItems` does, `ItemGrid.tsx:58-60`).

## F. Tests that pin order, dates or markup
- `web/tests/unit/cards.test.tsx`: pure newestFirst/sections with `{slug, publishedAt}` fixtures; card markup including `<time dateTime=publishedAt>` and one `<a>` per card; home pages checked against newestFirst. Changing the sort key needs the fixtures revisited (a createdAt-falls-back-to-publishedAt rule keeps them passing).
- `web/tests/unit/schema.test.ts:83-92` getPublished order; `content-graph.test.ts:51-65` newest-first backlinks and byMode. Both pass with a fallback.
- `web/tests/unit/digest*.test.ts`, `digest-window.test.ts`, `seo.test.ts:35-45,93`, `llms.test.ts:116`: pin publishedAt/updatedAt where it must stay.
- `web/tests/unit/home-sample.test.ts` (order kept), `dev-series.test.ts` (series.order), `philosopher-order.test.ts` (lead).
- `web/tests/e2e/openers.spec.ts:40-80`: 12 visible, focus on `li` number 13, no-JS shows all. A sort control needs its own cases here.
- `web/tests/e2e/developer-english.spec.ts:70-80`: scans text by selector (`.card-meta`, `.more-items`) for language; a new control's text would be checked.
- `web/tests/e2e/no-js.spec.ts:58-70` publication `<time>` on item pages; `home-modes.spec.ts:28-45` and `home.spec.ts:41+` doors match newestItems; `philosopher-stub.spec.ts:41+` lead; `r10-admin-dashboard.spec.ts:124-131` updatedAt order.
- `web/tests/unit/import*.test.ts`, `weekly-write-draft.test.ts`, `weekly-job.test.ts`, `cms-*.test.ts`: writers; add preserve cases.
- `scripts/test-integrity.sh` (core `scripts/test_integrity.py`, `scripts/TEST-INTEGRITY.md`): fails when a test id present on base is gone or newly skipped (renaming counts), or a guarded file changes (`.github/workflows/**`, `scripts/verify.sh`, vitest and playwright configs, the gate itself). Excuse: `tests-removed: <id> — <reason>` in the PR body plus the label. Adding tests and editing assertions is free.

## G. Counts (published items, read from `web/content/items`; 103 files, 102 published)
| List | Items | In the 2026-09-18 batch | Distinct publishedAt |
|---|---|---|---|
| developer blog | 24 | 0 | 17 |
| developer projects | 10 | 0 | 5 |
| together posts | 37 | 20 | 17 |
| philosopher blog | 23 | 0 | 23 |
| philosopher articles | 8 | 0 | 8 |
| largest philosopher category (bible-and-interpretation) | 12 | 0 | 12 |
No file has `createdAt` yet.

The batch is `yahadutechnologia-10..29`, all in series `yahadutechnologia`. Their source note ends `date-from-drive-modified`.
- Together posts today: 8 newer posts, then the 20 (29 down to 10, by series.order), then parts 09..01 (2024-09-29 to 2024-11-28). No other together item sits between 2024-11-28 and 2026-09-18.
- So any earlier dates after 2024-11-28 that keep 10..29 ascending move **0** items in together posts, together home, doors and together tag pages (inferred from the listing).
- Dates before or among 2024-09..11 would move up to all 29 series entries relative to each other.
- Lists that mix modes would reorder, because developer and philosopher items fall in that window: RSS `all`, llms-full.txt, cross-mode tag pages that hold a batch tag (e.g. רמב״ם, 13 items, 1 from the batch; תפילה, 4 items, 2 from the batch).
- The visible change would be the date on the 20 cards only if cards show the new date.

## Not confirmed
- Whether re-inserting a `<li>` replays its CSS rise-in in every browser (normal CSS behaviour, not run here).
- Next.js behaviour for `searchParams` / `useSearchParams` on these static pages: from general knowledge; `node_modules` was not installed, and `web/AGENTS.md` says to read the bundled docs first.
- No test, build or browser run was done.
- Real creation dates for existing items (git history or Drive) were not examined; so the exact reorder count for a backfill is unknown.
- Whether RSS, welcome mail and admin list should follow creation order is a product choice.
