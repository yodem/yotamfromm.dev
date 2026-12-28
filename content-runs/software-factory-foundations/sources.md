# Sources: software-factory-foundations

Full notes from the Trove book: `research-notes.md` (read in full, pp. 1-61).

## Trove (his research, private book: cite by idea, never by private detail)
1. **Software Factory — Field Research & Decision Guide (2026-11)**, Trove `cmwtqlsfo3luy0jqbrki78g8z`. The factory as a production line of stations (p. 5); the bottleneck moves (p. 5); deploy is "the least mature station in every source" (p. 19); every human intervention is a bug report on the factory (p. 3); retro loop the part most people miss (pp. 22, 42); build order measure → verification → gates → reviewers → retro → intake (p. 29); agent-written unit tests are weak evidence (p. 16).
2. **Software Factory Primer** (his artifact, 2026-11-19) (private artifact; link not kept). Flow ticket → triage → plan page → lead → lanes → integration → review lenses → PR → browser QA → fixer → merge → watch, with evals and knowledge as side rails.

## Public sources (linked inline)
3. Dan Shapiro, The five levels: https://www.danshapiro.com/blog/2026/01/the-five-levels-from-spicy-autocomplete-to-the-software-factory/ (L0 to L5 dark factory).
4. StrongDM, factory principles: https://factory.strongdm.ai/principles (holdout scenarios).
5. Joe Paravisini, Building a Software Factory: https://joeparavisini.com/writing/building-a-software-factory/ (signal → triage → plan → execute → validate → ship → compound; graduated autonomy).
6. Augment, how they built their software factory: https://www.augmentcode.com/blog/beyond-ai-coding-agents-how-we-built-augments-software-factory ("add agents where work piles up").
7. Faros, AI acceleration whiplash: https://www.faros.ai/research/ai-acceleration-whiplash (review time and incidents rise; vendor telemetry).
8. Spotify, feedback loops for background coding agents: https://engineering.atspotify.com/2025/12/feedback-loops-background-coding-agents-part-3 (worst failure: a PR that passes CI but is wrong).

## His tools (repo excerpts in repos.json)
9. `/ticket` (claude-skills/ticket/SKILL.md): Problem / Idea / Direction, no implementation; "until then /ticket is the only intake".
10. `/drive` size table (claude-skills/drive/SKILL.md): planning depth by kind of work; the lead writes no product code.
11. Plan review (claude-skills/drive/plan-review.md): two zero-context lenses, plan-vs-code and what-is-missing; lead verifies each finding.
12. red-first (claude-skills/drive/red-first.md): a check must fail before the work.
13. `/code-review-x` (claude-skills/code-review-x/SKILL.md, rules_from_findings.py): opposite harness reviews; findings become candidate REVIEW.md rules on his yes.
14. PR and QA (claude-skills/drive/pr-qa.md): QA checklist from the diff, Haiku walkers on the Vercel preview, PASS only with proof.
15. verify (yotam-site/.claude/skills/verify/SKILL.md): screenshots changed pages, fails on console errors.
16. Watch (claude-skills/drive/watch.md): read-only, status probes; on ATTENTION report, fixing or rolling back is his call.

## Added 2026-11-26 (Yotam shared "Factory Generator.md")
17. His Factory Builder artifact data (`factory-data.json`, private; the Downloads file holds only the page shell): 20 components across Plan, Foundation, Build, Verify, Ship and Learn; build sequence measure → verification → risk router and merge gates → reviewer topology → retro loop → intake and triage; graduated autonomy. Used for one sentence: the ten parts are the core of a fuller twenty-component map.
