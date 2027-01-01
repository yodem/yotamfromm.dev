# Creation order and sorting (2027-01-01)

repo: yotamfromm.dev
worktree: /Users/yotamfromm/dev/yotamfromm.dev/.claude/worktrees/order-and-sort
branch: order-and-sort
base: b6287ef
kind: feature
size: standard
ticket: yodem/yotamfromm.dev#17

## In plain words
Lists on the site follow the day a piece was created, not the day it was edited or published. Cards show that same day.
A reader can choose newest, oldest or most read above each list. Projects change most: today nine of ten show the same
edit date and their order ignores when each one began.

Kill if: fewer than five sort choices a month by 2027-04-01; then remove the control and keep the creation dates.
Decider: Yotam

## Goal criteria
- G1 Every reader-facing list, home section and next-to-read list orders by creation date; an edit or a publish never changes that date.
- G2 Every item whose creation date is known to differ has it in its file; estimated dates are marked and shown as month and year.
- G3 A reader can order every section, category and mode tag list by newest, oldest or most read, by touch, mouse and keyboard, in Hebrew and English, and the choice survives a reload and the back button.
- G4 Without script, or when view counts are off, the lists stay whole and no dead control shows.
- G5 Feeds, the digest, the sitemap, IndexNow and page metadata keep their publication and update dates.

## Decisions
- Q1 Which sort control? Decision: A Segmented row of radio buttons. Alternatives: B The sentence in the page head becomes the control; C Small select menu; D Writing line by month. Consequences: Every order is visible and one tap away. If skipped: Readers only ever see one order. Measure: sort choices per week on list pages Review: 2027-04-01
- Q2 Which orders? Decision: A Newest, oldest, most read. Alternatives: B Also shortest read and recently updated. Consequences: The two orders Yotam named plus reading from the start. If skipped: The row wraps or hides choices. Measure: share of sort choices per order Review: 2027-04-01
- Q3 Which date does a card show? Decision: A Creation date. Alternatives: B Publication date. Consequences: Dates and order always agree. If skipped: Cards look out of order. Measure: reports of a list that looks out of order Review: 2027-04-01
- Q4 What is the creation date of a project? Decision: A Repository creation day. Alternatives: B Day the page was added. Consequences: Projects follow the order they were begun. If skipped: Projects stay bunched on one week. Measure: projects whose card date differs from the repository date Review: 2027-04-01
- Q5 What does most read count? Decision: A All views since the start. Alternatives: B Last 90 days. Consequences: No new endpoint. If skipped: A new endpoint for almost the same order today. Measure: age of the top five per list Review: 2027-04-01
- Q6 Where does the control appear? Decision: A Sections, categories and mode tags. Alternatives: B Sections only. Consequences: One behaviour everywhere. If skipped: A reader loses the control on a category page. Measure: pages with more than one item and no control Review: 2027-04-01
- Q7 Dates for yahadutechnologia 10 to 29? Decision: A Estimates shown as month and year. Alternatives: B Keep the false date. Consequences: An honest, approximate date. If skipped: Twenty posts keep a false date. Measure: estimates later replaced by a real date Review: 2027-04-01 lead (e2e): "Yotam in chat: estimate them, no export"
- Challenge: gives items their own creation date and adds a sort control Alternatives: only fix the dates of ten projects; sorting was asked for as well Consequences: wrong if readers never sort; then the control goes and the date rule stays

## Changes
- scope-ok: web/content/items/developer/academic-writer.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/developer/agentic-label-engineering.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/developer/anki.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/developer/jewish-philosophy.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/developer/learn-toolkit.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/developer/maagarim-reader.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/developer/nli-newspapers-mcp.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/developer/orchestration.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/developer/video-studio.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/developer/yotamfromm-dev.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/philosopher/abraham-hegel-kierkegaard.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/philosopher/fact-and-baggage-after-simchat-torah-massacre.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/philosopher/from-another-place-esther-4-14.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/philosopher/nietzsche-between-man-and-his-fellow.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/philosopher/qumran-halakha-and-philosophy.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/philosopher/religious-progress-kant-hermann-cohen.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/philosopher/shadal-on-genesis-1.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/philosopher/shomer-emunim-analysis.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/philosopher/vayeshev-philo-joseph-statesman.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-10.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-11.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-12.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-13.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-14.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-15.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-16.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-17.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-18.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-19.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-20.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-21.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-22.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-23.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-24.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-25.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-26.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-27.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-28.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/content/items/together/yahadutechnologia-29.md creation date from the table in this plan (Step 3 names the folder)
- scope-ok: web/src/app/(philosopher)/philosopher/category/[slug]/page.tsx needed by the step that changed it: an intro or label that no longer applies
- scope-ok: web/src/components/developer/read/copy.ts needed by the step that changed it: an intro or label that no longer applies
- scope-ok: web/src/components/philosopher/copy.ts needed by the step that changed it: an intro or label that no longer applies
- scope-ok: web/src/lib/agents/exporter.ts an estimated date must not read as an exact day in the agent pages
- scope-ok: web/src/lib/agents/markdown.ts an estimated date must not read as an exact day in the agent pages
- scope-ok: web/tests/unit/agents-approx-date.test.ts an estimated date must not read as an exact day in the agent pages
- scope-ok: web/tests/unit/publish.test.ts one estimate falls on the old shared date, so the test expects the estimate note
- New items take the earlier of today and their publication date; cause: plan fault (an old text added today would have read as created today).
- The browser tests run on the bare server with mocked view counts; cause: new fact (openers.spec.ts does not run on the stub server).
- scope-ok: web/src/lib/day.ts one shared check for a real calendar day, from the code review
- scope-ok: web/src/lib/cms/editor/fields.ts uses that shared check
- scope-ok: web/tsconfig.json lets the schema import a file with its extension, which plain Node needs
- scope-ok: web/tests/unit/schema.test.ts impossible days are refused
- Most read shows once one item has a view, not three; cause: plan fault (a category of two pieces never offered it).
- scope-ok: web/src/app/(developer)/developer/blog/[slug]/page.tsx an estimated day must not go out as an exact date (code review)
- scope-ok: web/src/app/(developer)/developer/projects/[slug]/page.tsx an estimated day must not go out as an exact date (code review)
- scope-ok: web/src/app/(philosopher)/philosopher/articles/[slug]/page.tsx an estimated day must not go out as an exact date (code review)
- scope-ok: web/src/app/(philosopher)/philosopher/posts/[slug]/page.tsx an estimated day must not go out as an exact date (code review)
- scope-ok: web/src/app/(together)/together/posts/[slug]/page.tsx an estimated day must not go out as an exact date (code review)
- scope-ok: web/src/components/seo/ItemJsonLd.tsx an estimated day must not go out as an exact date (code review)
- scope-ok: web/src/lib/seo/routes.ts an estimated day must not go out as an exact date (code review)
- scope-ok: web/tests/unit/estimated-date-outputs.test.ts an estimated day must not go out as an exact date (code review)
- scope-ok: web/tests/unit/import.test.ts an estimated day must not go out as an exact date (code review)
- scope-ok: web/tests/unit/seo.test.ts an estimated day must not go out as an exact date (code review)

## Insights
- Project cards, not posts, were the visible fault: nine of ten showed one edit date, and they ordered by the day their page was added.

## Assumptions
- proven: one comparator orders everything and a second helper re-sorts by publishedAt (web/src/lib/items.ts:80, web/src/components/ui/ItemGridSections.ts:10).
- proven: the schema drops unknown keys, so the new fields must be added to it (web/src/lib/schema.ts:16).
- proven: admin saves and bulk actions keep unknown frontmatter; the pipeline draft writer and the importer rebuild it (web/src/lib/editor.ts:87, web/scripts/content/draft-item.ts:54, web/scripts/import/import.ts:279).
- proven: the fold counts positions and marks opened cards with data-shown (web/src/components/ui/more-items.css:5, web/src/components/ui/MoreItems.tsx:12).
- proven: GET /api/views takes up to 50 keys and the longest list has 37 items (web/src/lib/views/validate.ts:6).
- proven: Yotam asked on 2026-11-04 that a project page shows its last update (web/src/components/developer/read/DevReadPage.tsx:48); the page keeps it beside the creation date.
- proven: yahadutechnologia 10 to 29 carry the source file's last edit as publishedAt, as their source notes say (web/content/items/together/yahadutechnologia-10.md:12).
- inferred: re-inserted cards may replay their entrance motion; settled by Step 5.

## Out of scope
- Site search (#18).
- Filters, and sorting on series pages, home pages and the cross-mode tag page.
- The admin list and its publication date column.

## Review focus
- The fold after a sort, and hydration: the first render equals the server order.
- No writer drops or rewrites createdAt.
- publishedAt and updatedAt keep their jobs in feeds, digest, sitemap and metadata.

## Creation dates
Every other item keeps its publishedAt as its creation date.

| Item | createdAt | Evidence |
|---|---|---|
| developer/yotamfromm-dev | 2026-10-25 | repository created |
| developer/video-studio | 2026-08-30 | repository created |
| developer/orchestration | 2026-08-27 | repository created |
| developer/academic-writer | 2026-03-06 | repository created |
| developer/agentic-label-engineering | 2026-09-20 | repository created |
| developer/learn-toolkit | 2026-03-17 | repository created |
| developer/anki | 2026-01-11 | repository created |
| developer/jewish-philosophy | 2025-07-04 | repository created |
| developer/maagarim-reader | 2026-08-27 | repository created |
| developer/nli-newspapers-mcp | 2026-05-11 | repository created |
| philosopher/fact-and-baggage-after-simchat-torah-massacre | 2026-10-02 | source document created |
| philosopher/from-another-place-esther-4-14 | 2026-07-02 | source document created |
| philosopher/religious-progress-kant-hermann-cohen | 2026-02-17 | source document created |
| philosopher/nietzsche-between-man-and-his-fellow | 2025-08-25 | source document created |
| philosopher/abraham-hegel-kierkegaard | 2025-08-15 | source document created |
| philosopher/qumran-halakha-and-philosophy | 2025-07-22 | source document created |
| philosopher/shomer-emunim-analysis | 2025-07-31 | source document created |
| philosopher/shadal-on-genesis-1 | 2025-05-08 | source document created |
| philosopher/vayeshev-philo-joseph-statesman | 2026-12-03 | content run opened |
| together/yahadutechnologia-10 | 2025-02-15 | estimate (createdApprox): order only |
| together/yahadutechnologia-11 | 2025-04-11 | estimate (createdApprox): the four sons, a holiday greeting: eve of Pesach 2025 |
| together/yahadutechnologia-12 | 2025-05-15 | estimate (createdApprox): order only |
| together/yahadutechnologia-13 | 2025-06-15 | estimate (createdApprox): order only |
| together/yahadutechnologia-14 | 2025-07-01 | estimate (createdApprox): order only |
| together/yahadutechnologia-15 | 2025-07-15 | estimate (createdApprox): order only |
| together/yahadutechnologia-16 | 2025-08-01 | estimate (createdApprox): order only |
| together/yahadutechnologia-17 | 2025-08-15 | estimate (createdApprox): order only |
| together/yahadutechnologia-18 | 2025-09-10 | estimate (createdApprox): order only |
| together/yahadutechnologia-19 | 2025-09-30 | estimate (createdApprox): asking forgiveness before Yom Kippur 2025 |
| together/yahadutechnologia-20 | 2025-10-15 | estimate (createdApprox): between 19 and 21 |
| together/yahadutechnologia-21 | 2025-10-30 | estimate (createdApprox): week of Lech Lecha 2025 |
| together/yahadutechnologia-22 | 2025-11-11 | estimate (createdApprox): yahrzeit of Rabbi Sacks, 20 Cheshvan |
| together/yahadutechnologia-23 | 2025-12-15 | estimate (createdApprox): order only |
| together/yahadutechnologia-24 | 2026-03-18 | estimate (createdApprox): learn-toolkit repository created the day before |
| together/yahadutechnologia-25 | 2026-03-31 | estimate (createdApprox): eve of Pesach 2026 |
| together/yahadutechnologia-26 | 2026-05-01 | estimate (createdApprox): order only |
| together/yahadutechnologia-27 | 2026-05-20 | estimate (createdApprox): follows 26 |
| together/yahadutechnologia-28 | 2026-08-13 | estimate (createdApprox): Rosh Chodesh Elul 2026 |
| together/yahadutechnologia-29 | 2026-09-18 | estimate (createdApprox): Yom Kippur 2026; last edit of the source file |

## Validation
- scripts/verify passes, the new browser tests pass on a built server, and the repo's verify skill shows the changed pages without console errors.
- The lead runs the repo's verify skill with --routes for the five section lists, one category, one tag and one project page, in both themes.
- The lead checks after the merge that the live project list opens with yotamfromm.dev and ends with Jewish Philosophy, and reads the deploy result too.

## Step 1: Commit the plan [G1]
executor: lead
files: docs/plans/2027-01-01-order-and-sort.md, docs/plans/2027-01-01-order-and-sort/page.json
Produces: the approval record.
- check: git log -1 --format=%s -- docs/plans/2027-01-01-order-and-sort.md | grep -q approved
- check: git ls-files --error-unmatch docs/plans/2027-01-01-order-and-sort/page.json

## Step 2: Creation date in the schema, the order and the writers [G1] [G5]
executor: auto
files: web/src/lib/schema.ts, web/src/lib/items.ts, web/src/lib/created.ts (new), web/src/lib/rss.ts, web/src/lib/editor.ts, web/src/lib/newsletter/welcome-mail.ts, web/src/lib/agents/dev-series.ts, web/src/components/ui/ItemGridSections.ts, web/src/components/ui/ItemGrid.tsx, web/scripts/content/draft-item.ts, web/scripts/content/pipeline.mjs, web/scripts/import/import.ts, web/tests/unit/created-order.test.ts (new), web/tests/unit/created-writers.test.ts (new)
Produces: optional createdAt and createdApprox fields, one createdOf(item) helper that falls back to publishedAt, and one comparator used everywhere except the feed, which sorts by publishedAt on its own. A new item gets createdAt on the day it is made. An admin edit writes createdAt as the old createdAt, else the old publishedAt, so changing the publication date never moves a piece. The pipeline overwrite and the importer keep createdAt and createdApprox. Tests cover each writer, both fields, and an edit that changes publishedAt.
- check: cd web && npx vitest run tests/unit/created-order.test.ts tests/unit/created-writers.test.ts
- check: cd web && npx tsc --noEmit

## Step 3: Real creation dates in the content [G2]
executor: auto
files: web/content/items, web/tests/unit/created-content.test.ts (new)
after: 2
Produces: the dates of the table in Creation dates, nothing else in the files. For yahadutechnologia 10 to 29 publishedAt becomes the same estimate, and the source note says estimated from the text and the series order.
- check: cd web && npx vitest run tests/unit/created-content.test.ts
- check: test "$(grep -l '^createdApprox: true' web/content/items/together/*.md | wc -l | tr -d ' ')" = 20
- check: test "$(grep -L '^createdAt:' $(grep -lE '^type: project' web/content/items/developer/*.md) | wc -l | tr -d ' ')" = 0

## Step 4: The dates a reader sees [G2]
executor: auto
files: web/src/lib/created.ts, web/src/components/ui/Card.tsx, web/src/components/ui/ItemRow.tsx, web/src/components/ui/ItemGrid.tsx, web/src/components/ItemList.tsx, web/src/components/ItemPage.tsx, web/src/components/scene/SceneLead.tsx, web/src/components/together/TogetherPost.tsx, web/src/components/philosopher/Reader.tsx, web/src/components/developer/read/DevReadPage.tsx, web/messages/he.json, web/messages/en.json, web/tests/unit/created-display.test.ts (new), web/tests/unit/cards.test.tsx
after: 2
Produces: lists, cards, openers and next-to-read show the creation date; an estimated date shows as month and year everywhere, item pages included; a project page shows created and updated. Other item pages keep their publication date.
- check: cd web && npx vitest run tests/unit/created-display.test.ts tests/unit/cards.test.tsx
- check: cd web && npx tsc --noEmit

## Step 5: Sort control [G3] [G4]
executor: auto
files: web/src/components/ui/SortedList.tsx (new), web/src/components/ui/sorted-list.css (new), web/src/components/ui/sort-order.ts (new), web/src/components/ui/ItemGrid.tsx, web/src/components/ui/MoreItems.tsx, web/src/components/ui/more-items.css, web/src/components/engagement/ViewCount.tsx, web/src/app, web/src/components/ModeTagPage.tsx, web/messages/he.json, web/messages/en.json, web/tests/unit/sort-order.test.ts (new), web/tests/e2e/openers.spec.ts
after: 4
Produces: option A of the design round, newest, oldest and most read, kept in ?sort=. The browser tests go into openers.spec.ts, which both servers already run, so the guarded Playwright config stays as it is. They cover: a press and arrow keys, Hebrew and English, reload, back from an item, no script, views off, the fold reset after a sort, and no replayed entrance motion.
- check: cd web && npx vitest run tests/unit/sort-order.test.ts
- check: cd web && npx playwright test tests/e2e/openers.spec.ts
- check: cd web && npm run --silent check:messages && npm run --silent lint:tokens

## Step 6: Docs [G1]
executor: auto
files: docs/adr/0007-creation-date-orders-lists.md (new), docs/architecture.md, docs/product.md, docs/README.md, docs/interface-v3.md, docs/decisions.md, DESIGN.md, .claude/skills/content/SKILL.md
after: 5
Produces: the rule, the control and the field written down.
- check: grep -q createdAt docs/adr/0007-creation-date-orders-lists.md
- check: grep -q createdAt docs/interface-v3.md
- check: cd web && npm run --silent lint:tokens

## Publish
- Push the branch order-and-sort, open one pull request that closes #17, and merge it after the review and the checks pass. The merge deploys the site. Yotam gave his yes for both features in chat on 2027-01-01.
