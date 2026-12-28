# Outline: repo-docs-vs-llm-wiki (English, developer article)
Approval by delegation (Yotam, 2026-11-26: the run request, items 1-5). Waits for his review.
(diagram: layers by scope, from the code up to the wiki, with where session memory fits)
- [x] C1. Hook: the group question (memory for agents locally and in the cloud: git, Linear, Trove?) and the split answers, no names. Thesis verbatim.
- [x] C2. Two questions in one: memory of what happened vs knowledge of how things work; the group's own answers sorted by scope.
- [x] C3. The repo layer and why: versioned with the code, changed in the same PR, readable by any agent on any machine with file tools, no second retrieval path (Hoegun You). Examples: content repo, engineering repo.
- [x] C4. What it looks like in my repos: docs convention, three core files with caps, front matter covers and last-reviewed, pointer block in CLAUDE.md, docs-fresh in CI; this repo bootstrapped two days ago. (repo)
- [x] C5. What to write there: what the agent cannot infer; Gloaguen; AAIF test; CLAUDE.md short (Claude docs table). Comments as memory (group point; Bansal).
- [x] C6. The layer above: cross-repo architecture, company practices, research; my Trove books; convention line, repo ADR wins on conflict; alternatives (context repo, hub, org instructions).
- [x] C7. Session memory: auto memory per repo; what proved true moves into docs.
- [x] C8. Where my own setup breaks the rule: this site's writing rules live in Trove; to move into the repo. Honest uncertainty ("the idea is not clear in my mind").
- [x] C9. A test for the reader and the next step: clone-only test; questions.

## Revision 2026-11-26 (Yotam)
"for the memory different approaches, I want you to explain all the different approaches and what you can do, like the options you have, and then what I recommend, which is similar to what Sochnei Habinah podcast said. You can also look it in the notebookalam."
Applied: three option sections (one repo, across repos, short-term), each ending in "What I recommend", aligned with podcast ep. 34 (NotebookLM notebook "software factory", sources analysis-podcast34.md and the transcript); a freshness section; the audit findings (artifacts/briefs/2026-11-26-memory-review-report.md, "What the article should change" points 1-6) replace the single counter-example. First version kept as draft.v1.md in git history (commit 40545bd).

## Revision 2026-12-15 (Yotam)
"make the post ... a bit broader ... address [Software Factory] there and add some reference to my Software Factory articles ... what's important about the second brain, what's important about 'document everything,' and 'thing in Git,' and then show the different approaches."
- [x] C1b. Series link: this post is the knowledge part of the Software Factory series (foundations, core components); core post linked again in the across-repos recommendation.
- [x] C2b. Why a second brain, and what goes in it: Forte's term; agents forget at session end; OpenAI harness (unreachable knowledge does not exist); "document everything" = a defined home, written at the end of the task (his Trove LLM-wiki book, quoted); GitLab handbook-first; counter-evidence (Gloaguen, Khatri ablation); document everything, load little.
- [x] C2c. Why Git: docs as code (Write the Docs); three gains for agents (any clone reads it, same PR, CI check); limits (multi-repo services, non-code knowledge).
- [x] C2d. The approaches to a second brain: personal notes, LLM wiki (Karpathy; his retired Obsidian vault), context repo (podcast, Hoegun You), curated library (Trove, Sahar Carmel labelled vendor), fact extraction (his bake-off); comparison table; no source compares store vs repo files on delivered work.
Approaches are bold-led paragraphs, not headings: the English prose-shape cap is 10 headings and 3,000 prose words (now 10 and 2,998). Short-term and audit sections trimmed where the new sections cover them.
