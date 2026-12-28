# Sources

- content-runs/software-factory-foundations/factory-data.json, components n=1 Intake, 3 Spec & requirements, 4 Planning & decision surface, 9 Implementation loop, 10 Verification & testing, 11 Code review, 12 PR & merge gates, 13 Deploy & release, 14 Post-deploy monitoring, 16 Learning loop (retro): plain, approaches (name, what, pros, cons), recommended, why.
- content-runs/software-factory-foundations/research-notes.md (his Trove research book); verified external URL used: https://www.augmentcode.com/blog/beyond-ai-coding-agents-how-we-built-augments-software-factory (bottleneck moves as coding speeds up).
- content-runs/software-factory-foundations/draft.md (opener, linked as the first post) and content-runs/software-factory-intake/draft.md.
- repos.json (foundations): claude-skills/ticket/SKILL.md (/ticket <idea>), drive/plan-review.md (two plan-review lenses), drive/pr-qa.md (QA walkers, screenshots), drive/red-first.md (a check must fail before the work), drive/watch.md (post-merge watch), code-review-x/SKILL.md (cross-harness review).
- Podcast analysis (Sochnei Habinah, episode thirty-four; Hebrew auto-transcript, paraphrased only): decision points listed in the common brief.

## Added 2026-12-03 (revision around his thirteen points)

- **His points:** `yotam-core-points.md` (dictated 2026-12-03). The order of the outline.
- **Trove "Software Factory — Complete Reference"** (cmwtqlsfo3luy0jqbrki78g8z), read this run: p. 13 (§7 execution
  environment: "This is you (dev server, herdr panes)"), p. 53 (one shared knowledge store), p. 54 (route by size),
  p. 56 (tests first, then prune; unit tests are not proof), p. 57 (reviewer family; narrow lenses), p. 60 (three
  north-star numbers, baseline first), p. 61 (three human checkpoints), p. 69 (release gates: merges and deploys gated by
  the owner; rollback printed, never run; rollback not rehearsed; deploy is the least mature station), p. 111 (Q5, Q7,
  Q11, Q12, Q13), p. 112 (Q15, Q17, Q18, Q28), p. 114 (repo kit; ADR 0008 tickets on GitHub Issues and one Project, since
  2026-12-01), p. 115 (his Stage 0 baseline record: replay four weeks of history, base 0%, review 2026-12-29).
  Excerpts in `repos.json`.
- **His repo, current state** (`~/.claude/skills`, read 2026-12-03): drive/ticket/SKILL.md (GitHub issue + the ticket
  board; supersedes the Linear version of claude-skills/ticket/SKILL.md kept earlier in repos.json, which is history),
  code-review-x/SKILL.md (fresh by default, cross for risky paths or 500+ lines), drive/merge-classes.json (every class
  disabled), drive/retro.py (proposes, never edits), drive/watch.md (post-merge watch is read-only HTTP and service
  status).
- **The builder** (`~/dev/artifacts/factory/2026-12-03-factory-builder/`, the scrubbed copy of Factory Generator from
  plan step 3): index.html "How to use this" panel (four steps; CLI line still a placeholder), data.json meta (25
  components, 105 decisions). Screenshots: planned by plan step 4 as three WebP files under
  `web/public/media/software-factory-core-components/` (not made yet at outline time).
- **Drafts to reuse** (not published): `web/content/items/developer/software-factory-beyond-the-core.md` (execution
  environment options; metrics and the three numbers; skip list; order to add things) and
  `web/content/items/developer/repo-docs-vs-llm-wiki.md` (repo docs vs cross-repo layer; the clone-into-an-empty-folder
  test). Published and linkable: `/developer/blog/llm-wiki-source-of-truth/`, `/developer/blog/software-factory-foundations/`.
- **How I work:** the real route is `/developer/how-i-work/` (web/src/app/(developer)/developer/how-i-work/page.tsx).
- **Web quotes** (`evidence.json`, verified against the excerpts captured in repos.json by the foundations run, not
  refetched): Spotify (PR passes CI, still wrong), Augment (the bottleneck moves), Joe Paravisini (triage routes; "LLMs
  are not ready to determine their own work").

## Added 2026-12-03 (draft, Yotam's call 1 and 2)

- **The Software Factory** (community guide by Ofir Makmal), https://thesoftwarefactory.site/ : the playbook of ten
  plays, the Lights Out simulator (https://thesoftwarefactory.site/lights-out/) and factorymeter
  (https://github.com/marshal-org/factorymeter). Plays cited: "Set a baseline. Keep measuring."
  (https://thesoftwarefactory.site/playbook/set-a-baseline/) and "Decide up front, in batches"
  (https://thesoftwarefactory.site/playbook/decide-up-front/). Fetched 2026-12-03; excerpts in `repos.json`.
