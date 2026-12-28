# yotam-site: spec and plan (2026-10-21)

Goal: a static personal site with two themes (developer, philosopher), every claim traced to the personal Trove,
publicly safe, built and previewed locally, with a deploy plan. Nothing is deployed.

## Design decision
Three mockups are in `docs/mockups/` (A toggle, B two entrances, C daf layout). **Chosen: B, two entrances, plus
C's commentary margin on the philosopher page.**
- Home (`/`): two halves, developer (slate, mono) and philosopher (parchment, serif), side by side on a desktop
  and stacked on a phone. The name sits on the seam. The visitor sees both sides of one person before choosing.
- `/developer/` and `/philosopher/`: each a full page in its own theme. A fixed "other side →" link goes to the
  twin page.
- Light and dark: each theme has both, following `prefers-color-scheme`, with a manual toggle stored in
  localStorage (try/catch). `?theme=light|dark` forces one, for screenshots.
- Why not A: a visitor sees one side and may never flip. Why not C: the three-column daf collapses on a phone and
  the metaphor carries the design.
- Grounding: UI/UX Design Principles for AI Agents ch. 3 (three tiers, 16px base, 600-800px measure); Vercel Web
  Interface Guidelines (focus-visible, reduced motion, dark mode, RTL).

## Stack
Plain HTML and CSS with one small script, no framework and no npm dependencies. `scripts/build.sh` copies `src/`
to `dist/` and runs the checks. Why: three pages do not need a framework; there are no dependencies to rot or to
supply-chain; any static host serves it; no server, no tracking, no analytics, and no third-party requests: system font
stacks only (no web fonts), so the "no tracking" footer is literally true.

## Language
English first. Hebrew appears where it is native (course titles, terms, a one-line Hebrew epigraph) as
`lang="he" dir="rtl"` spans and blocks, with logical CSS properties. A full Hebrew version waits on Yotam's answer.

## Steps
Base sha: a0174956da1d4c0d23fd7589845e4c6306341c5d.

1. **Copy and sources** (lead, Opus). `content/copy.md` holds the exact site text with section ids; `sources.md`
   maps each section id to its Trove page.
   - `test "$(grep -cE '^## ' content/copy.md)" -ge 10`
   - `for id in $(grep -oE '^## [a-z-]+' content/copy.md | cut -c4-); do grep -q "\`$id\`" sources.md || exit 1; done`
2. **Site** (Sonnet 5.5, in `src/`): the three pages, `src/assets/site.css`, `src/assets/theme.js`, and `scripts/build.sh`.
   - `sh scripts/build.sh` exits 0 and `test "$(find dist -name '*.html' | wc -l | tr -d ' ')" = 3`
   - every copy section id appears as `id="..."` in dist: `for id in ...; do grep -rq "id=\"$id\"" dist || exit 1; done`
   - `grep -c 'dir="rtl"' dist/philosopher/index.html` > 0, and `grep -rE 'http://' dist` prints nothing (exit 1)
3. **Checks and screenshots** (Haiku 5.5, in `scripts/`, parallel with 2): `scripts/safety-check.sh` and
   `scripts/screenshots.sh`.
   - `sh scripts/safety-check.sh dist` exits 0; on `tests/fixtures/unsafe/` it exits 1
   - `sh scripts/screenshots.sh` writes 12 PNGs (3 pages × 1280/390 × light/dark): `test "$(ls screenshots/*.png | wc -l | tr -d ' ')" = 12`
4. **Verify** (lead): serve on localhost, view every screenshot. `manual`: both themes at both widths, light and
   dark, no horizontal scroll at 390px, Hebrew renders RTL.
5. **Deploy plan** (lead): `deploy-plan.md` with host, domain, cost, steps.
   - `grep -qE '^## Host' deploy-plan.md && grep -qE '^## Domain' deploy-plan.md && grep -qE '^## Cost' deploy-plan.md && grep -qE '^## Steps' deploy-plan.md`
   - `git remote | wc -l` = 0 (nothing pushed)
6. **Review**: `/code-review-x --base a017495 --json`, fix CRITICAL/HIGH.

## Acceptance mapping
Brief 1 → steps 2, 3, 4. Brief 2 → step 1. Brief 3 → step 3. Brief 4 → step 5. Brief 5 → step 6.

## Approval
Yotam is away and delegated the design and plan decisions (brief: "Don't wait: Yotam asked you to decide").
The plan was sent to the manager session as status. It has no `## Publish` section: no push, deploy or message
beyond the manager status.
