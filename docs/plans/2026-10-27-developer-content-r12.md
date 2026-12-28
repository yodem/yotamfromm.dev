# r12: An English developer section people can learn from, implementation plan

> **For agentic workers:** steps use checkbox (`- [ ]`) syntax. Tasks 1-3 and 6 are code and Trove work in the lead
> session; tasks 4 and 7 are Workflows; task 5 is the design round. Base: `ab6ccde` (main after PR #2).

**Goal:** the developer section becomes English and LTR, with a Medium-like reading page (inspired by
squid-club.com/blog), and its 22 items (all but `hebrew-book-producer`) and six How I work pages are rewritten so a
reader, or the reader's agent, learns how each tool was built, why, how Yotam checked that it works, what he learned,
and how to use it, with real commands and prompts to copy. Home, together and philosopher stay Hebrew RTL.

**Architecture:** the developer mode group renders with locale `en` and `dir="ltr"`; shared components take the
locale from the mode instead of the fixed `LOCALE`. The writing standard lives in Trove and every writer and critic
reads it first; deterministic gates check shape, numbers, commands and safety. A pilot of three pages comes first,
the reading page is designed around them (3 directions + 1 unusual), and Yotam signs off on both before the rest.

**Tech stack:** Next.js 16 in `web/` (a root layout per mode group), next-intl, Markdown via `src/lib/markdown.ts`,
vitest, Playwright + axe, the personal `trove` CLI (`--no-session`), the Workflow tool, the design-site recipe.

## Decisions (Yotam, 2026-10-27)

- Developer blogs and projects are English; only the philosopher side is Hebrew; together stays Hebrew.
- The whole developer section is English and LTR: chrome, lists, item pages, How I work, export panel, next-to-read.
- The Hebrew developer items are replaced at the same URLs (git history and research input only).
- Keep what worked: the avatar, "copy to your agent" (the export panel), next-to-read, the chapters. The main
  content is the problem.
- Reading pages should feel like squid-club.com's blog post or a Medium article; designed with the design-site
  recipe, 3 directions + 1 unusual, desktop and phone.
- Safety gate: allow `herdr`, "dev server", Tailscale and `~/dev/<repo>`; keep host names, IPs, tailnet addresses,
  home paths, `localhost` and tokens blocked. (Approved.)
- Guidelines: a new chapter in the Trove Website Guidebook, read by the content pipeline.

## The writing standard (goes into the Trove chapter in task 1)

- It is a blog about his projects, written by a person. **No fixed template.** Every page still answers: why I built
  it, what I researched first, how I built it step by step, how I checked whether it works, what I learned, whether
  I still use it and why, and how you can use it. The reader should feel it is relevant to them and get value.
- **The story behind a change, not the version**: "I noticed X didn't work, so I added Y, and it turned out Z". No
  version numbers, release dates or publish status unless the fact itself matters to the reader.
- **Many copyable commands**, GitHub-style, and the prompts he actually used. Retired tools (e.g. `orchestration`,
  which he no longer uses) show their commands as history and say what replaced them.
- **Balanced**: what was better, what wasn't, why he stopped or why he always uses it.
- **The agent test**: pasted into an agent, the page lets it install, run or rebuild the thing, or apply the lesson.
- **The principle**: always try your tools. "אל תאמין בעצמך עד יום מותך" (Mishnah, Avot 2:4), quoted once on How I
  work with an English rendering; every page's checking applies it without repeating it.
- **Reference post's moves** (squid-club.com): an anecdote opening and a closing that returns to it, a standfirst that
  states the stakes, short paragraphs with one-line beats, bold-led steps, a "what to do on Monday" style ending,
  annotated further reading.
- **Plain English, no AI tells**: no slogans, no "it's not X, it's Y" flourishes, no inflated verbs; product and
  feature names as the product spells them (a Trove *manuscript*, skill, plugin, hook, MCP server, worktree, pane).
- Hebrew pages (philosopher) keep the r11 Hebrew brief, and the same two rules in Hebrew: no Hebrew stand-in for a
  named feature, no translated slogans.

## Global constraints

- Every command and prompt is copied from a real source (repo file, README, skill or command file, Trove journal) and
  listed with that source in the page's research notes; placeholders are written `<like-this>`.
- No secret, host name, IP address, tailnet address or home-directory path in public text (gate after task 2).
- Item frontmatter: `lang: en`, `title` and `summary` in English; nothing else changes. `hebrew-book-producer` is not
  touched (it stays Hebrew until Yotam says otherwise; the page sets `lang="he" dir="rtl"` on its body).
- Nothing is pushed, merged or deployed without Yotam's go-ahead.

## Review focus

1. Mixed direction: a Hebrew name, a Hebrew quote or Hebrew tag inside an English page must render RTL inside its own
   run (`dir="auto"`/`<bdi>`), and English inside a Hebrew page the reverse; tested on a fixture with both.
2. Shared components left on the fixed `LOCALE`: a developer page with any Hebrew chrome string fails a test that
   scans the page's chrome (header, nav, footer, export panel, next-to-read) for Hebrew letters.
3. Physical-direction CSS (left/right, `translate` signs, arrow icons) that assumed RTL: every developer page at
   375 and 1280 has no horizontal scroll and arrows point the reading direction (e2e).
4. An invented command: the commands gate fails it.
5. A copy button that copies the label or line numbers: the e2e compares the clipboard with the code exactly.

---

### Task 1: The writing standard in Trove, read by the content pipeline

**Files:** Trove `Website Guidebook · design-site` (`cmvne838b05wr0jujsbpxgmzy`): new page `GB · Content: developer
writing` (the standard above, one good and bad example pair per rule, a `> Load this page when:` line), a line on
page 1, an entry in the feedback log (p. 11). Modify `.claude/commands/content/draft.md` and `README.md` to read it.

- [ ] Check: `trove --no-session items toc cmvne838b05wr0jujsbpxgmzy | grep -c "Content: developer writing"` = 1.
- [ ] Check: `grep -c "Content: developer writing" .claude/commands/content/draft.md` ≥ 1.

### Task 2: The safety gate allows public tool names

**Files:** `web/scripts/safety-patterns.txt`; its unit test.

- [ ] Tests first: `herdr`, `dev server`, `Tailscale`, `~/dev/repo` pass; `yotam-server`, `10.0.0.5`, `x.ts.net`,
      `/Users/a`, `/home/a`, `localhost:3000`, a `ghp_` token fail. Then remove the four patterns.
- [ ] Check: the gate's vitest file passes with more than 0 tests.

### Task 3: The developer section in English and LTR

**Files:** `web/src/i18n/routing.ts` (locales `he`, `en`; still no URL prefix), `web/messages/en.json` (every key the
developer chrome uses), a `localeOfMode(mode)` helper, `src/app/(developer)/layout.tsx` (`lang="en" dir="ltr"`,
English fonts per DESIGN.md), shared components that read `LOCALE` switched to the mode's locale; physical CSS in
developer styles made logical. SEO: `og:locale` `en_US`, `<html lang>`, RSS and `llms.txt` entries for developer.

- [ ] Tests: every developer route has `lang="en" dir="ltr"`; home, together and philosopher keep `he`/`rtl`; the
      chrome scan (review focus 2) finds no Hebrew on developer pages; the mixed-direction fixture (focus 1); no
      horizontal scroll at 375/1280 (focus 3); axe 0 light and dark; the token gate.
- [ ] Check: `npx tsc --noEmit`, `node scripts/check-tokens.mjs`, the new e2e spec and the existing developer, matrix
      and smoke specs pass.

### Task 4: Pilot content (three pages), English

- [ ] Run the content workflow (below) on `orchestration` (retired: why built, what the trials showed, why he
      stopped, what replaced it), `hidden-tests-trial` and the How I work `working-modes` page (the `/drive` skill).
- [ ] Gates on each: prose-shape, numbers-trace, commands-trace (task 6 adds it; until then the facts critic checks
      by hand), safety patterns.

**Content workflow per page** (research → write → critique and revise, at most 3 rounds):
1. *Research* (Sonnet): the old item and its `source` refs, the repo (`gh` for `yodem/*`, local checkouts), README,
   CHANGELOG, skills, commands, tests, and Trove journals → `facts.md`: motivation, research done, build steps as a
   causal chain, how it was checked and what that showed, lessons, current use and why, and verbatim commands and
   prompts, each with its source path.
2. *Write* (Opus): reads the Trove standard and `facts.md`; writes the page in English.
3. *Critics* in parallel: English editor (Opus: voice, AI tells, flow); reader value and the agent test (Sonnet); facts,
   balance and commands (Sonnet, runs the gates). Ready when all three say ready and every gate exits 0.

### Task 5: The reading page design, around the pilot pages

- [ ] Brief from: the squid-club structure notes (standfirst, author block with read time, contents with progress
      and section prev/next, heading anchors, further reading, tags, share and copy link), Medium's reading measure,
      the Website Guidebook (all rules), WoW DSN rules, and what stays (avatar, export panel, next-to-read, chapters).
- [ ] Build 3 directions + 1 unusual as real pages over the pilot content (design-site recipe: plain Opus +
      frontend-design + Guidebook; DESIGN.md tokens only), each with code blocks (copy button, "Terminal"/"Prompt"
      labels) and a prompt block. Screenshot each at 375 and 1280, light and dark.
- [ ] **Gate:** Yotam reads the pilot pages and picks a direction; his notes go into the Trove standard and the
      Guidebook before tasks 6 and 7.

### Task 6: Build the chosen design, the copy buttons and the commands gate

**Files:** the item and project page components (`ItemPage.tsx`, `ProjectStory.tsx`, the How I work page with an
optional Markdown body from `web/content/how-i-work/<slug>.md`), `web/src/components/prose/CodeCopy.tsx`,
`web/src/lib/markdown.ts` (fence language as `data-lang`), styles (tokens only), `web/scripts/content/commands-trace.mjs`,
`prose-shape.mjs` limits for English (headings ≤ 10, list items ≤ 12, code outside the prose share). The How I work
index gets the Mishnah with its English rendering.
- [ ] e2e: copy copies exactly, the label shows, `aria-live` announces it, no button without JS; contents progress and
      anchors work; axe 0; 320/375 fit. Unit: commands-trace passes a traced line, fails an invented one, exempts
      `<placeholder>` lines; the How I work loader renders practices when the body is missing.

### Task 7: The other 19 items and 5 How I work pages, then the cross-item pass

- [ ] The content workflow with the updated standard. How I work pages teach, with commands: `harness` (Claude Code
      and Codex, herdr panes, the dev server), `working-modes` (done in the pilot), `knowledge-system` (Trove: books,
      manuscripts, the librarian, the CLI), `tools` (the plugins and MCP servers he uses and how to install them),
      `learning-loop` and `conventions` (the rules and the hooks that enforce them). Writers may rename or merge pages.
- [ ] Cross-item pass: repeated stories, term drift, links between pages that tell the same story.
- [ ] Check: every page passes all four gates (a loop, exit 0 each).

### Task 8: Verify, review, hand over

- [ ] `tsc`, token gate, full vitest and Playwright (known failures `admin.spec.ts:167`, `next-config.test.ts`).
- [ ] `/code-review-x --base ab6ccde` (UI, i18n and content lenses); fix CRITICAL and HIGH.
- [ ] Close: Yotam reads; PR and deploy only on his go-ahead.

## Cost

About 250-350 agents for 28 pages (the r11 workflow was 242 agents, ~16M tokens), plus the design round (4 directions,
about 4 Opus builds and their screenshots). The pilot and the design round together are about a fifth of the total.
