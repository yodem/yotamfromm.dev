# yotam-site: content relations from data (W3), weekly Trove sync (W2), skill check (W1)

- Repo: /Users/yotamfromm/dev/yotam-site (remote yodem/yotam-site, private; Next.js in web/, Vercel)
- Worktree: /home/user/dev/wt/ys-site-data on the dev server (ssh user@dev-server). The Mac main checkout has two live sessions and is 12 commits behind origin; Trove "Projects · yotam-site" p6 says builds and tests run on the dev server.
- Branch: feat/site-data-and-trove-sync (new, from origin/main)
- Base sha: e6d88a9edbbad1646ab451d7c783d9a3aee04cf1 (origin/main at approval, 2026-11-19; was 735550d at planning, the 14 commits between touch newsletter and image files only)
- Q numbers (Q1-Q6) are shared across the four plans in this folder.
- Verify and Review run over ssh on the dev server, which has ~/.claude/skills/drive/drive-scope-check.py (plan-lint stays on the Mac) and ~/.claude/skills/code-review-x; Step 1 copies this plan from ~/dev/docs on the Mac into the worktree before committing it.
- Linted against: a `git archive origin/main` extract.
- Siblings: aw-skill-routers.md, hbp-book-router-fixes.md, bina-trove-sync.md. Order inside this plan: W3 steps (2-5) before W2 steps (6-10) on one branch; W3 owns nothing under how-i-work, so the two never edit the same file.

## In plain words

Your plugins still show many commands because the clean-up stopped halfway: academic-writer's new branch was never finished, pushed or installed, and every old command name was kept as a forwarding stub, so the `/` menu stayed long even where the model's list got short. This run finishes academic-writer (four commands: write, setup, library, courses), fixes the two bugs in the merged hebrew-book-producer router, removes the forwarding stubs if you agree, and ends with the new versions installed on this Mac. Separately, a weekly job on the dev server will read your Way-of-Work pages in Trove and open one pull request per site (yotam-site and bina-yetera) for you to review; nothing goes live until you merge it. For the "relations in Postgres" idea, the plan keeps relations in the content files and generates them at build time, because the site has about 300 links in total, no build reads the database, and your own Website Guidebook asks for a data file, not a database; it does remove the hard-coded lists that remain (menus, duplicated label names, unregistered tags).

## Goal criteria

- G1 yotam-site's content skill stays one listed skill (W1 target, already met on origin/main).
- G2 Navigation menus come from one data file: no literal list of nav items in components (R-TE-17).
- G3 Category and series names have one source (labels.json); the duplicates in messages/he.json and en.json are gone or derived.
- G4 Every tag in front matter is in a per-mode tag registry; an unknown tag fails the build (R-CT-05, R-UX-41).
- G5 A build-time content graph adds "linked from" (backlinks) to item pages, computed once per build from body links and front matter; no database read at build or request time.
- G6 The weekly sync reads only allowlisted Trove pages, by page id, with AI Radar denied, and writes only how-i-work files plus a source-hash manifest.
- G7 Deterministic gates block the PR on any path outside the allowlist, any safety-pattern hit or private name in JSON or .md bodies, or a failing how-i-work test.
- G8 One PR per site on a fixed branch, updated in place; a rerun with unchanged sources changes nothing; the job runs on the dev server under a user timer.

## Decisions

- Relations stay in content files and are computed at build time; Neon keeps runtime data only. Alternatives: content tables in Neon as the source (node and edge tables, edited in the admin), or a derived Neon index upserted from files at publish. Consequences: about 300 tag links, 82 category links, 46 series links and 21 body links (facts-w3 section 3) fit in memory; no Guidebook rule names a database (R-TE-17 says "a file, collection or generated manifest"); builds never read Neon today and previews would need a database branch. A derived index becomes worth it only when a request-time feature needs relations (for example views per series in the admin); that is a later goal.
- Trove pages are addressed by stable page id, never by page number. Alternatives: page numbers, as bina's claims do. Consequences: page numbers drift on every save (115 bina quote pins broke this way); a page id that disappears fails the export closed.
- The model step gets no shell and no network: the wrapper script does Trove reads, git and gh. Alternatives: a Claude run with Bash that does everything. Consequences: the job holds private data and writes to a public site (the "lethal trifecta" in research.md); taking shell and network from the model means it cannot merge, push or fetch, whatever a page says.
- The private-name denylist (third-party WhatsApp groups and people from the AI Radar) lives outside the repo on the dev server, mode 600, built by the exporter. Alternatives: add the names to safety-patterns.txt. Consequences: patterns in the repo would publish the names they guard; the gate fails closed when the file is missing.
- The job does not regenerate how-i-work.json. Alternatives: run sync.mjs in the job. Consequences: sync.mjs reads the host's ~/.claude (web/scripts/how-i-work/sync.mjs:22), so a dev-server run drops entries installed only on the Mac; that file stays a Mac-side manual step.
- Challenge: the plan builds an export, a model step, gates and a timer. Alternatives: the simplest version is a weekly reminder to run `/content` by hand against the Trove pages. Consequences: Yotam asked for something that walks the documentation for him; the gates are what make an unattended run safe, so the plan keeps them.
- Publish boundary as below: Way-of-Work p11-13, 15, 16, 19, 32, 34 by page id; Inventory, Machines, Platform, every AI Radar page and every other book denied (Yotam, Q4). Alternatives: allow the whole Way of Work chapter. Consequences: a new component needs an allow.yaml entry first.
- If GitHub refuses `--draft`, open a normal PR labelled `do-not-merge` (Yotam, Q6). Alternatives: no PR, a branch only. Consequences: the label is the only merge brake on a private free-plan repo; Yotam merges by hand.
- Relations in files plus a build graph, no Neon content tables (Yotam, Q3). Alternatives: Neon as source or a derived Neon index. Consequences: see the first decision.

## Changes

- none yet

## Insights

- none yet

## Assumptions

- proven: related posts are computed from series and category, not stored: web/src/lib/content.ts:72
- proven: the philosopher nav is a literal list in code: web/src/lib/modes.ts:92
- proven: static routes are a literal list: web/src/lib/routes.ts:10
- proven: sync.mjs reads the host's ~/.claude: web/scripts/how-i-work/sync.mjs:22
- proven: the component leak test reads only components/*.json, not the .md bodies: web/tests/unit/how-i-work-components.test.ts:12
- proven: the allowlist comment still forbids herdr, which r12 allowed: web/content/how-i-work.config.yaml:8
- proven: the tools component names no Trove source: web/content/how-i-work/components/tools.json:8
- proven: the existing dev-server units are not installed by the build: ops/dev-server/yotam-site-weekly.service:1
- proven: the existing weekly unit reads secrets from an EnvironmentFile: ops/dev-server/yotam-site-weekly.service:14
- inferred: yotam-site has no GitHub workflow that could auto-merge a PR (no .github folder on origin/main, facts-w2 1.4); re-checked in Step 1 by `test ! -d .github`.
- proven: the Neon client is the HTTP serverless driver, used only by stores: web/src/lib/comments/neon.ts:3
- inferred: the dev server's `trove` login reads the personal books non-interactively (whoami worked over BatchMode ssh, facts-w2 3.4); settled by Step 5's export check.
- inferred: `claude -p` is authenticated on the dev server (only `--version` was run); settled by Step 8's dry run.
- inferred: GitHub refuses draft PRs on these private repos (no draft PR ever existed: facts.md); the wrapper falls back to a normal PR with the `do-not-merge` label. Settled at the first real run (Publish).

## Publish boundary (what may leave Trove)

- Source: book cmv2pma4n0kqi0jl9opqfqys7 only, the page ids in web/scripts/trove-sync/allow.yaml only. Any page whose title starts with "WoW · AI Radar" or "AI Radar Changelog" is refused even if listed; a listed id that is missing fails the run.
- Output: English prose and practice records in web/content/how-i-work/*.md and components/*.json, plus web/content/how-i-work/.trove-manifest.json (page id, title, sha256, book version). Nothing else in the diff.
- Never in output: host names, IPs, tailnet names, home paths, emails, tokens, Trove page text quoted at length (over 25 words), Sefaria or work-profile material, names of people other than Yotam, names of WhatsApp groups or communities. Enforced by safety-patterns.txt, findPrivate, and the off-repo private-name list.

## Out of scope

- A source page for the tools component (its input is the Mac's installed plugins); regenerating how-i-work.json; glossary or word links (none exist today); merging the 193 single-use tags (content judgement for Yotam); any Neon schema change.

## Review focus

- The model step's allowed tools and the wrapper's path gate: can any input make the run touch a path outside the allowlist or push to main?
- The denylist file: missing or empty must fail closed.
- Nav and label changes: same rendered HTML for every route before and after (the e2e suite).

## Step 1: Worktree on the dev server, plan commit, baseline [G1]

executor: lead
files: docs/plans/2026-11-19-yotam-site-data-and-trove-sync.md (new)
Produces: the worktree on the dev server at origin/main plus the plan commit; baseline tests pass; the content skill count is confirmed.

- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data && git merge-base --is-ancestor e6d88a9edbbad1646ab451d7c783d9a3aee04cf1 HEAD'
- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data && test "$(python3 scripts/skill_budget.py measure .claude/skills --commands .claude/commands --field listed_skills)" = 1'
- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && npm ci && npx vitest run --no-file-parallelism'
- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data && test ! -d .github'

## Step 2: Navigation from one data file [G2]

executor: auto
files: web/content/nav.json (new), web/src/components/Header.tsx, web/src/lib/modes.ts, web/src/lib/routes.ts, web/src/components/SectionNav.tsx, web/tests/unit/modes.test.ts, web/tests/unit/routes.test.ts, web/tests/unit/philosopher-order.test.ts, web/tests/unit/nav-from-data.test.ts (new)
Produces: header items, mode nav, section owners and static routes read from nav.json (labels stay message keys); a fixture test mutates one entry and sees exactly that link change; existing nav tests keep passing.

- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && npx vitest run tests/unit/nav-from-data.test.ts tests/unit/section-nav.test.ts tests/unit/modes.test.ts tests/unit/routes.test.ts tests/unit/philosopher-order.test.ts'
- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && ! grep -nE "href: \"/" src/components/Header.tsx src/lib/modes.ts src/components/SectionNav.tsx && ! grep -nE "^  \"/developer/" src/lib/routes.ts'

## Step 3: One source for category and series names [G3]

executor: auto
files: web/content/labels.json, web/messages/he.json, web/messages/en.json, web/src/components/labels.ts, web/src/app/(developer)/developer/series/SeriesStrip.tsx, web/src/app/(developer)/developer/series/[slug]/page.tsx, web/scripts/check-messages.mjs, web/tests/unit/labels-controlled.test.ts, web/tests/unit/labels-single-source.test.ts (new)
Produces: Hebrew and English names for all 19 categories and 5 series only in labels.json (an `en` field added); the `categories` and `series` blocks and their `_scope` entries removed from both message files; labels.ts serves `labelNames("he"|"en")` from labels.json.

- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && npx vitest run tests/unit/labels-single-source.test.ts tests/unit/labels-controlled.test.ts tests/unit/check-messages.test.ts'
- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && ! grep -nE "^  \"(categories|series)\": \{" messages/he.json messages/en.json'
- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && npm run prebuild'

## Step 4: Per-mode tag registry [G4]

executor: auto
files: web/content/tags.json (new), web/src/lib/schema.ts, web/src/lib/items.ts, web/tests/unit/tags-registry.test.ts (new)
Produces: tags.json listing every existing tag per mode (generated once from front matter); the loader throws on a tag missing from its mode's registry; the test copies one item into a fixture folder with an unregistered tag and expects the load to fail.

- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && npx vitest run tests/unit/tags-registry.test.ts'
- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && npx vitest run --no-file-parallelism'

## Step 5: Build-time content graph with backlinks, checked on the running site [G5]

executor: auto
files: web/src/lib/graph.ts (new), web/src/components/ItemPage.tsx, web/src/lib/content.ts, web/tests/unit/content-graph.test.ts (new), web/scripts/smoke-site-data.sh (new)
Produces: one memoized graph (items, tags, series, body links, backlinks) loaded once per build; `nextToRead` moves onto it unchanged; item pages show "linked from" when backlinks exist; the smoke script builds, starts `next start` on a free port, fetches /developer/ and asserts the first nav.json href is in the header, fetches an item known to have a backlink and asserts the "linked from" block, then stops the server and exits non-zero on any miss.

- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && npx vitest run tests/unit/content-graph.test.ts'
- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && test -f src/lib/graph.ts && ! grep -nE "getRunStore|getCommentStore|neon\(" src/lib/graph.ts'
- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && bash scripts/smoke-site-data.sh'
- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && npx playwright test --retries=1 --reporter=json > /tmp/ys-pw.json; node -e "const r=require(\"/tmp/ys-pw.json\");if(!r.stats||r.stats.expected<1)process.exit(2);const bad=[];const walk=s=>{(s.specs||[]).forEach(sp=>sp.tests.forEach(t=>{if(t.status===\"unexpected\")bad.push(sp.file.split(\"/\").pop()+\":\"+sp.line)}));(s.suites||[]).forEach(walk)};r.suites.forEach(walk);const ok=new Set([\"admin.spec.ts:167\",\"sefaria.spec.ts:65\"]);const extra=bad.filter(b=>!ok.has(b));console.log(\"failed:\",bad.join(\" \")||\"none\");process.exit(extra.length?1:0)"'
- scope-ok: web/src/components/developer/read/DevReadPage.tsx renders the linked-from block (ItemPage's default export is unused); check 4 compares against origin/main's two known failures (admin.spec.ts:167, sefaria.spec.ts:65) with one retry for parallel flakes (Yotam 2026-11-20)

## Step 6: Trove export with a default-deny page allowlist [G6]

executor: auto
files: web/scripts/trove-sync/allow.yaml (new), web/scripts/trove-sync/site.json (new), web/scripts/trove-sync/export.mjs (new), web/content/how-i-work/.trove-manifest.json (new), web/tests/unit/trove-sync-export.test.ts (new), web/tests/fixtures/trove-sync (new)
Produces: export.mjs is site-neutral (byte-identical in bina): it takes `--allow <file>` (book id, page id, expected title prefix, target) and `--site <site.json>`; resolves the Q4 page numbers to page ids once and writes them into allow.yaml; calls `trove --no-session items get <book>:<page> --json` per id; refuses AI Radar titles and unknown ids; writes page text into `<clone>/.trove-sync-src/` (gitignored); writes the manifest (sorted, no timestamps); with `--denylist` writes ~/.config/trove-sync/private-names.txt mode 600 from the Radar pages' community and person names.

- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && npx vitest run tests/unit/trove-sync-export.test.ts'
- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && PATH=$HOME/.local/bin:$PATH node scripts/trove-sync/export.mjs --allow scripts/trove-sync/allow.yaml --site scripts/trove-sync/site.json --out /tmp/ys-trove-src --manifest /tmp/ys-manifest.json && test "$(ls /tmp/ys-trove-src | wc -l | tr -d " ")" -ge 6 && ! grep -ril "ai radar" /tmp/ys-trove-src'
- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && PATH=$HOME/.local/bin:$PATH node scripts/trove-sync/export.mjs --denylist && test -s ~/.config/trove-sync/private-names.txt && test "$(stat -c %a ~/.config/trove-sync/private-names.txt)" = 600'

## Step 7: Gates over the whole diff, bodies included [G7]

executor: auto
files: web/scripts/trove-sync/gate.mjs (new), web/scripts/trove-sync/site.json, web/tests/unit/how-i-work-components.test.ts, web/tests/unit/trove-sync-gate.test.ts (new), web/content/how-i-work.config.yaml
Produces: gate.mjs is site-neutral and reads allowed path globs and the file cap from site.json; it fails on a changed path outside the globs, more than 15 files, a safety-pattern or findPrivate hit, a private-name line, any 25-word run copied from `.trove-sync-src`, a missing or empty private-name list, or a change to the private-name file during the run; the component leak test also reads the six content/how-i-work/*.md bodies; the stale herdr comment fixed. The gate test seeds each violation and expects a non-zero exit.

- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && npx vitest run tests/unit/trove-sync-gate.test.ts tests/unit/how-i-work-components.test.ts tests/unit/how-i-work.test.ts tests/unit/safety-patterns.test.ts'
- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && grep -q "content/how-i-work/.*\.md\|\"how-i-work\".*\.md" tests/unit/how-i-work-components.test.ts && grep -q "readdirSync" tests/unit/how-i-work-components.test.ts'

## Step 8: How-I-work page text from data, and the model prompt [G6, G7]

executor: auto
files: web/content/how-i-work/page.json (new), web/src/components/developer/how-i-work/components.ts, web/src/components/developer/howIWork.ts, web/src/components/developer/HowIWorkSection.tsx, web/src/app/(developer)/developer/how-i-work/page.tsx, web/tests/unit/cards.test.tsx, web/scripts/trove-sync/prompt.md (new), web/tests/unit/how-i-work-page-data.test.ts (new)
Produces: HOW_EPIGRAPH and PRINCIPLE_DEEP_DIVE values move to page.json (the exports stay, now read from data; R-TE-17); prompt.md tells the model to update only components whose manifest hash changed, keep each component's `source` pages, paraphrase, and stay inside the publish boundary.

- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && npx vitest run tests/unit/how-i-work-page-data.test.ts tests/unit/how-i-work-components.test.ts tests/unit/cards.test.tsx'
- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && ! grep -nE "quoteHe: \"|PRINCIPLE_DEEP_DIVE[^=]*= \{" src/components/developer/how-i-work/components.ts src/components/developer/howIWork.ts'

## Step 9: The wrapper and two dry runs [G8]

executor: auto
files: web/scripts/trove-sync/run.sh (new), web/tests/unit/trove-sync-run.test.ts (new)
Produces: run.sh runs the scripts from its own folder against a target clone (TROVE_SYNC_CLONE): fetches, checks out the head of `trove-sync/yotam-site` (local in the clone, else on origin, else origin/main), exports into `.trove-sync-src/`, compares the manifest with that branch's copy and prints "no changes" and exits 0 when equal; else runs `claude -p` in the clone with prompt.md, `--allowedTools "Read(.trove-sync-src/**)" "Read(web/content/how-i-work/**)" "Edit(web/content/how-i-work/**)" "Write(web/content/how-i-work/**)"` and `--disallowedTools Bash WebFetch WebSearch`, then gate.mjs and the how-i-work tests, then commits on `trove-sync/yotam-site` and prints "committed <sha>"; unless DRY_RUN=1, pushes only that ref (a guard refuses any other ref) with --force-with-lease after a fetch, and creates or edits one PR (draft, else labelled do-not-merge). It never calls `gh pr merge`. The run test fakes trove, claude and gh on PATH and covers: no-change exit, gate failure stops before commit, ref guard, draft fallback.

- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data/web && npx vitest run tests/unit/trove-sync-run.test.ts'
- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data && rm -rf /tmp/ys-sync-dry && PATH=$HOME/.local/bin:$PATH DRY_RUN=1 TROVE_SYNC_CLONE=/tmp/ys-sync-dry bash web/scripts/trove-sync/run.sh | tail -1 | grep -q "^committed "'
- check: ssh user@dev-server 'cd /tmp/ys-sync-dry && test "$(git diff --name-only origin/main...HEAD | wc -l)" -gt 0 && test "$(git diff --name-only origin/main...HEAD | grep -cv "^web/content/how-i-work/")" = 0'
- check: ssh user@dev-server 'cd ~/dev/wt/ys-site-data && PATH=$HOME/.local/bin:$PATH DRY_RUN=1 TROVE_SYNC_CLONE=/tmp/ys-sync-dry bash web/scripts/trove-sync/run.sh | tail -1 | grep -q "no changes"'
- check: manual Yotam reads the dry-run diff in /tmp/ys-sync-dry (the lead pastes `git diff --stat` and one changed component) and confirms the text stays inside the publish boundary.

## Step 10: Timer units, checked under systemd [G8]

executor: auto
files: ops/dev-server/trove-sync-yotam-site.service (new), ops/dev-server/trove-sync-yotam-site.timer (new), ops/dev-server/INSTALL.md
Produces: a weekly Persistent timer and a oneshot service (PATH with %h/.local/bin and the nvm node bin, TROVE_SYNC_CLONE=%h/dev/trove-sync/yotam-site), not enabled by the build; INSTALL.md section with the Publish commands.

- check: ssh user@dev-server 'systemd-analyze --user verify ~/dev/wt/ys-site-data/ops/dev-server/trove-sync-yotam-site.service ~/dev/wt/ys-site-data/ops/dev-server/trove-sync-yotam-site.timer'
- check: ssh user@dev-server 'systemd-run --user --wait --pipe -p Environment="PATH=/home/user/.local/bin:/home/user/.nvm/versions/node/v22.22.3/bin:/usr/bin:/bin" -p Environment=DRY_RUN=1 -p Environment=TROVE_SYNC_CLONE=/tmp/ys-sync-dry bash /home/user/dev/wt/ys-site-data/web/scripts/trove-sync/run.sh | tail -1 | grep -q "no changes"'
- check: ssh user@dev-server 'gh auth status && ! systemctl --user is-enabled trove-sync-yotam-site.timer'

## Publish

Authorized by Yotam's approval (2026-11-19, "Approve, open PRs") and nothing beyond it: after every step check, the scope check, `/code-review-x`, the secret-shape scan and the leak gate pass on the diff, and only if a push of this branch builds no public Vercel preview, push feat/site-data-and-trove-sync and open one PR to yodem/yotam-site (draft, else labelled do-not-merge), body through pr-body-check.py. Not authorized: any merge or deploy, running export.mjs --denylist outside the build checks, installing or enabling the timer, starting the service for a real (non-dry) run.

## Decisions 2026-11-21 (Yotam, after step 9 dry run 1)

- Leak gate: gate.mjs skips any private-name entry that already appears in origin/main's content under site.allowedPaths; every other entry still blocks. Tests use synthetic names only.
- scope-ok: web/scripts/trove-sync/gate.mjs step 9 applies the approved already-public exemption (step 7's file)
- scope-ok: web/tests/unit/trove-sync-gate.test.ts tests for the already-public exemption
- Page identity: Trove regenerates page ids on save, so the publish boundary is the page's title prefix inside book cmv2pma4n0kqi0jl9opqfqys7, resolved from the level-1 TOC on every run; zero or 2+ matches, or an AI Radar title, fail closed. This replaces "stable page id" in G6 and the Decisions above; allow.yaml ids are hints and manifest keys.
- Source pages are stale (dated 2026-10-09): finish and test the sync with dry runs only; the timer stays disabled until Yotam refreshes those Way of Work pages. INSTALL.md says so.
- Step 10 check 2 PATH now includes the nvm node bin, as the service unit does (run.sh needs node); lead, 2026-11-21.
- scope-ok: .gitignore ignores the export scratch folders .trove-sync-src/ (step 6)
- scope-ok: web/src/lib/nav-data.ts typed loader for web/content/nav.json, used by Header and SectionNav (step 2)
- scope-ok: web/tests/e2e/admin-cms-editor.spec.ts fixture used a tag the step 4 registry rejects; now uses registered ones (step 5 fix)
- scope-ok: web/tests/unit/header-r8.test.ts asserted nav links in Header.tsx; now reads nav.json (step 4 report)
- scope-ok: web/tests/fixtures/trove-sync/allow.yaml fake allowlist for the export and run tests (step 6)
- scope-ok: web/tests/fixtures/trove-sync/bin/trove fake trove CLI so tests never call Trove (step 6)
- scope-ok: web/tests/fixtures/trove-sync/book.json fake book TOC and pages (step 6)
- scope-ok: web/tests/fixtures/trove-sync/site.json fake site config (step 6)
- scope-ok: web/messages/he.json CMS writes enforce the per-mode tag registry (review fix round 1, 0ff4c40)
- scope-ok: web/src/lib/editor.ts CMS writes enforce the per-mode tag registry (review fix round 1, 0ff4c40)
- scope-ok: web/src/lib/cms/editor/options.ts CMS writes enforce the per-mode tag registry (review fix round 1, 0ff4c40)
- scope-ok: web/src/lib/cms/editor/load.ts CMS writes enforce the per-mode tag registry (review fix round 1, 0ff4c40)
- scope-ok: web/src/lib/cms/editor/save.ts CMS writes enforce the per-mode tag registry (review fix round 1, 0ff4c40)
- scope-ok: web/tests/unit/cms-tag-registry.test.ts CMS writes enforce the per-mode tag registry (review fix round 1, 0ff4c40)
- scope-ok: web/tests/unit/cms-editor.test.ts CMS writes enforce the per-mode tag registry (review fix round 1, 0ff4c40)
- scope-ok: web/tests/unit/admin-access.test.ts CMS writes enforce the per-mode tag registry (review fix round 1, 0ff4c40)

## Split 2026-11-21 (Yotam, after review round 2 REDESIGN)

- Data-file work (steps 2-5, plus the new philosopher tags and the CMS tag-registry enforcement) ships now as its own branch and PR: feat/site-data, worktree /Users/yotamfromm/dev/wt/ys-site-data-only, from origin/main. Every content writer enforces the registry, including scripts/content/pipeline.mjs write-draft and the label skill.
- The weekly sync (steps 6-10) stays on feat/site-data-and-trove-sync, unpushed, for a later redesign when the Way of Work pages are refreshed: render Markdown to text with a real parser before every name/path/safety check, run claude -p with no inherited settings, hooks or MCP, gate every commit that gets pushed (or squash to one gated commit).
- scope-ok: .claude/skills/content/phases/label.md every content writer enforces the tag registry (review round 2 HIGH, split decision)
- scope-ok: web/scripts/content/draft-item.ts every content writer enforces the tag registry (review round 2 HIGH, split decision)
- scope-ok: web/scripts/content/pipeline.mjs every content writer enforces the tag registry (review round 2 HIGH, split decision)
- scope-ok: web/tests/unit/pipeline-flow.test.ts every content writer enforces the tag registry (review round 2 HIGH, split decision)
- scope-ok: web/tests/unit/weekly-write-draft.test.ts every content writer enforces the tag registry (review round 2 HIGH, split decision)
- scope-ok: web/next.config.ts packages content/tags.json for runtime routes (review round 2 HIGH)
- scope-ok: web/vitest.config.ts test-only ALLOW_MISSING_TAG_REGISTRY for fixtures without tags.json (review round 2 HIGH)
- scope-ok: web/src/components/philosopher/Reader.tsx linked-from block on every mode's item page (review round 1 HIGH)
- scope-ok: web/src/components/together/TogetherPost.tsx linked-from block on every mode's item page (review round 1 HIGH)
- scope-ok: web/tests/unit/linked-from-modes.test.ts linked-from block on every mode's item page (review round 1 HIGH)
- scope-ok: web/src/lib/agents/markdown.ts Markdown twins read category and series labels from labels.json (review round 1 HIGH)
- scope-ok: web/tests/unit/twin-labels.test.ts Markdown twins read category and series labels from labels.json (review round 1 HIGH)
