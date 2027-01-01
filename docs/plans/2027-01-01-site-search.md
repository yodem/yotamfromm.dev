# Site search (2027-01-01)

repo: yotamfromm.dev
worktree: /Users/yotamfromm/dev/yotamfromm.dev/.claude/worktrees/site-search
branch: site-search
base: order-and-sort
kind: feature
size: large
ticket: yodem/yotamfromm.dev#18

## In plain words
Readers can search every published piece, in Hebrew and English. Results show while typing: three panels side by side,
one for each part of the site, each with the sentence the word stands in. It understands Hebrew points, final letters
and attached prefixes. The search runs in the browser, and no query is sent or logged.

Kill if: fewer than ten visits a month to the search page by 2027-04-01.
Decider: Yotam

## Goal criteria
- G1 A reader finds a published piece by a word in its title, summary, tags, series or text, in Hebrew and English, whatever the points, final letters, quote marks or one attached prefix.
- G2 Only published, visible pieces can ever appear in the index files or the results.
- G3 The search page works by touch, mouse and keyboard, in both languages and themes, and every state has a clear message: start, loading, titles only, results, nothing, failed, no script.
- G4 Search is reachable from every public page: the header, the phone menu and Ctrl or Cmd and K; the header fits at every width from 1024 up.
- G5 No query reaches a server, a log, the host's analytics or GA4.

## Decisions
- Q1 What shape does search take? Decision: D Three panels side by side. Alternatives: A One ranked list; B Dialog over any page; C Field inside each index. Consequences: One view across all three parts, each in its own direction. If skipped: Readers find a piece only by browsing. Measure: searches that end in a click Review: 2027-04-01
- Q2 Where does the search run? Decision: A Own index in the browser. Alternatives: B Pagefind; C Postgres on Neon. Consequences: No new service, no query leaves the device. If skipped: A server would see every query and still lack Hebrew rules. Measure: size of the text index and time to first result on a phone Review: 2027-04-01
- Q3 What is logged? Decision: A Log nothing. Alternatives: B Count queries without results. Consequences: The privacy line on the page is true. If skipped: A log needs care and a notice. Measure: requests that carry a query Review: 2027-04-01
- Q4 What can be found? Decision: A Published pieces. Alternatives: B Also the CV and static pages. Consequences: One clear rule, the same as the feeds. If skipped: Static pages would need their own text source. Measure: queries for the CV that find nothing Review: 2027-04-01
- Q5 What happens to the browser test that says there is no search? Decision: A Replace it openly. Alternatives: B Keep its name and turn its meaning. Consequences: The test list stays honest. If skipped: The check stops the release. Measure: tests removed by this change Review: 2027-04-01
- Challenge: builds a search page with its own Hebrew matching Alternatives: a list of titles that filters as you type; it misses words inside the texts Consequences: wrong if readers do not open it; then it goes, as the first one did

## Changes
- scope-ok: docs/plans/2027-01-01-site-search/direction.md the settled design, committed with the plan
- scope-ok: web/src/components/guide/GuideAvatar.tsx its agent menu offered a twin that search pages do not have
- scope-ok: web/src/components/search/SearchRoute.tsx the server half both pages share
- scope-ok: web/src/lib/analytics/ga-events.ts our GA4 events are built there
- scope-ok: web/src/lib/search/client.ts the page side of the worker, kept apart so the worker file does not start itself
- scope-ok: web/src/lib/search/paths.ts one place that says where search lives, for the header and the proxy
- scope-ok: web/src/lib/search/address.ts keeps the words out of the address
- The words live in history.state and not after #q=, and GA4 is off on search pages; cause: new fact (two reviews found ways round a guard on requests).
- scope-ok: web/src/components/ui/SortedList.tsx a small leftover of the sorting review, fixed here
- scope-ok: web/src/lib/created.ts a small leftover of the sorting review, fixed here
- scope-ok: web/tests/unit/created-display.test.ts a small leftover of the sorting review, fixed here

## Insights
- The header of the developer side already overflowed between 1024 and 1100 on the live site; the search link could only go in once that was fixed.

## Assumptions
- proven: the Hebrew matcher with offsets exists and is tested (web/src/lib/search/normalize.ts:46).
- proven: getPublished is the one entry point for public output and leaves out drafts and hidden items (web/src/lib/items.ts:84).
- proven: a browser test asserts that there is no search and that /search/ answers 404 (web/tests/e2e/shell.spec.ts:82); a unit test maps /search/ to a mode home (web/tests/unit/modes.test.ts:49) and another says the page has no agent twin (web/tests/unit/llms.test.ts:151).
- proven: the design, labels, states and sizes are settled in the direction file (docs/plans/2027-01-01-site-search/direction.md:1).
- proven: a click on a button outside a form sends its text to GA4 unless data-ga-no-click is set (web/src/lib/analytics/click-map.ts:77).
- proven: the prototype's engine and labels exist outside the repo, in the design folder 2027-01-01-site-search-r1 (docs/plans/2027-01-01-site-search/direction.md:1).
- inferred: GA4, Vercel Analytics and Speed Insights may read the full address with its fragment; settled by Step 5.
- inferred: indexing about 100 texts blocks a phone unless it runs in a Web Worker; settled by Step 2.

## Out of scope
- A dialog, filters, lemmas, semantic search, word pairs across languages, search of the CV and static pages.
- Any log or count of queries.

## Review focus
- A draft or hidden piece in the index files. HTML from a text shown as markup in a result.
- The query leaking through analytics, a referrer or a request.
- The header between 1024 and 1280, and focus and status messages.
- A failed or slow index file: no endless loading.

## Validation
- scripts/verify passes, the browser tests pass on a built server, and the lead runs the repo's verify skill on /search/ and /developer/search/ and six other pages.
- After the merge the lead searches the live site for one Hebrew and one English word, reads the results, and watches the network panel for the query. Before the merge the same watch runs on the preview, where the analytics are on.

## Step 1: Commit the plan [G1]
executor: lead
files: docs/plans/2027-01-01-site-search.md, docs/plans/2027-01-01-site-search/page.json
Produces: the approval record.
- check: git log -1 --format=%s -- docs/plans/2027-01-01-site-search.md | grep -q approved
- check: git ls-files --error-unmatch docs/plans/2027-01-01-site-search/page.json

## Step 2: The index files and the engine [G1] [G2]
executor: auto
files: web/src/lib/search/engine.ts (new), web/src/lib/search/index-data.ts (new), web/src/lib/search/worker.ts (new), web/src/app/search-index/[part]/route.ts (new), web/next.config.ts, web/tests/unit/search-engine.test.ts (new), web/tests/unit/search-index.test.ts (new), web/tests/unit/search-queries.json (new)
Produces: two static files from getPublished (facts for titles, text for bodies, with generateStaticParams and the content files traced), and an engine on normalize.ts, grown from the prototype's engine, that parses and indexes the 1.5 MB of text in a Web Worker, drops the answer to an older query and reports a failed file as a failure, never as no results. It ranks title, then tags and series, then summary, then body, and returns passages with offsets. At least 30 real queries with expected results: points, final letters, abbreviations with quote marks, prefixes, maqaf, other wording, and words with no result.
- check: cd web && npx vitest run tests/unit/search-engine.test.ts
- check: cd web && npx vitest run tests/unit/search-index.test.ts
- check: cd web && npx tsc --noEmit

## Step 3: The search page [G3] [G5]
executor: auto
files: web/src/app/(home)/search/page.tsx (new), web/src/app/(developer)/developer/search/page.tsx (new), web/src/components/search/SearchPage.tsx (new), web/src/components/search/SearchField.tsx (new), web/src/components/search/SidePanel.tsx (new), web/src/components/search/SearchHit.tsx (new), web/src/components/search/PartCounts.tsx (new), web/src/components/search/search.css (new), web/src/lib/metadata.ts, web/src/lib/breadcrumbs.ts, web/src/lib/breadcrumb-labels.ts, web/src/proxy.ts, web/messages/he.json, web/messages/en.json, web/tests/e2e/openers.spec.ts, web/tests/unit/search-page.test.tsx (new)
after: 2
Produces: option D with every state of the direction file, noindex, out of the sitemap, no agent twin advertised, a breadcrumb. Result dates follow the creation date. The input has no name and a submit never leaves the page, so Enter before the script loads sends nothing. The page carries data-ga-no-click. Browser tests in openers.spec.ts for results in both languages, keyboard, titles only, a failed and a slow file, no result, no script, and back.
- check: cd web && npx vitest run tests/unit/search-page.test.tsx
- check: cd web && npm run --silent build && npx playwright test tests/e2e/openers.spec.ts -g search
- check: cd web && npm run --silent check:messages && npm run --silent lint:tokens

## Step 4: The ways in [G4]
executor: auto
files: web/src/components/Header.tsx, web/src/components/MenuPanel.tsx, web/src/components/search/SearchEntry.tsx (new), web/src/components/search/SearchShortcut.tsx (new), web/src/components/search/SearchPage.tsx, web/src/styles/shell.css, web/tests/e2e/shell.spec.ts, web/tests/unit/shell.test.ts
after: 3
Produces: the header link, the field in the phone menu and Ctrl or Cmd and K. On developer pages they lead to /developer/search/, elsewhere to /search/. A search from the menu while on a search page closes the menu and updates the results. The header fits at 1024, 1152, 1279, 1280, 1440 and 2000. The mode switch keeps leading to the home of a mode. Tests replace the one that says there is no search.
- check: cd web && npm run --silent build && npx playwright test tests/e2e/shell.spec.ts
- check: test "$(grep -c 'there is no site search' web/tests/e2e/shell.spec.ts)" = 0

## Step 5: Privacy and docs [G5]
executor: auto
files: web/src/components/engagement/AnalyticsCore.ts, web/src/components/engagement/AnalyticsClient.tsx, web/src/components/engagement/VercelInsights.tsx (new), web/src/components/RootShell.tsx, web/src/app/(home)/privacy/page.tsx, web/tests/unit/search-privacy.test.ts (new), docs/adr/0008-search-runs-in-the-browser.md (new), docs/README.md, docs/architecture.md, docs/product.md, docs/interface-v3.md, docs/decisions.md, DESIGN.md
after: 4
Produces: every GA event carries a page address without its fragment, also after moving between pages; a client wrapper strips it for Vercel Analytics and Speed Insights; the privacy note; and the docs that said there is no search brought up to date.
- check: cd web && npx vitest run tests/unit/search-privacy.test.ts
- check: cd web && npm run --silent build
- check: test -z "$(grep -n 'there is no site search' DESIGN.md)"
- check: test -f docs/adr/0008-search-runs-in-the-browser.md

## Publish
- Push the branch site-search, open one pull request that closes #18 after #17 is merged, add one tests-removed line and the label for the removed test in each screen size, and merge after the review and the checks pass. The merge deploys the site. Yotam gave his yes for both features in chat on 2027-01-01.
