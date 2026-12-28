# Outline (revision of 2026-12-03, around Yotam's thirteen points): pending his approval, claim by claim

Plan step 7: tick `- [x]`, edit in your words, or cut. The first version's outline is kept as `outline.v1.md`.
A claim marked `(needs source)` that is not sourced before drafting is left out of the draft.

Shape: his thirteen points (`yotam-core-points.md`) in his order, folded into eight body sections; then the builder; then
"What I run myself". Ten `##` headings in all, the site's cap for English developer pages (web/scripts/content/prose-shape.mjs:14).
Length: 1,200 to 3,000 words of prose. Budget: opening about 180 words, each body section about 220 (options, then what I
recommend, as in the first version), the builder about 350, "What I run myself" under 400. The first version runs 2,330
words, so the draft cuts its option lists hard and reuses the best sentences.
Every section: the options a team has, then what I recommend (his brief of 2026-11-26). The body stays general; claims
about his own setup live in the last section and must match the Trove reference book (repos.json).
Guidebook rules applied (R-DW-01..17): English LTR; options and a verdict both ways (R-DW-06); write for the reader's agent
(R-DW-07); no versions or dates told as news (R-DW-03); a diagram of the process (R-DW-17); no host names, IPs, home
paths or tokens (R-DW-12); no Claude byline (R-DW-15).

## Opening (no heading)
- [x] The reader's problem: people look for a software factory to install, a product or a pack, and start wiring
  autonomy before they have decided how work moves. (repo: trove p.61 "Don't mistake a tool rollout or factory marketing
  for a factory", the heading only; first version's opening)
- [x] The approved thesis, verbatim, as the thesis sentence of the opening paragraph. (thesis.md)
- [x] Roadmap: thirteen decisions in the order a task meets them, folded into eight sections; then the builder that turns
  them into your own factory; then a short look at what I run. Link the series opener. (yotam-core-points.md;
  /developer/blog/software-factory-foundations/)
- [x] (diagram: activity) One activity diagram of the line his points describe: ticket sources → classify → route (straight
  to production, or through stages with named people) → plan → critique → human decision → execute → review → tests and
  CI → preview and end-to-end → deploy, rollback, verify → log → improve, with the baseline as the frame around it.
  Caption says what each decision box is; text alternative; phone width. Replaces the first version's five-station text
  diagram. Ask: keep a text diagram, or a drawn one? (yotam-core-points.md)

## 1. ## Where the agents run, and what a day looks like (points 1, 2)
- [x] Options for where agents run: your laptop (simple, stops when the lid closes, you babysit); an always-on server with
  a terminal multiplexer (cheap, one machine); disposable cloud sandboxes with warm snapshots (scale, safe full
  permissions, setup cost); vendor background agents (no infrastructure, less control); a running copy of the system per
  pull request or worktree, so agents can test end to end. (repo: trove p.13; reuse software-factory-beyond-the-core.md
  "The execution environment")
- [x] Recommendation: start local or on one always-on machine, add a per-worktree running environment so a QA agent can
  drive the app, and look at sandboxes only when you need more than a handful of concurrent runs. (repo: trove p.13)
- [x] What a day looks like is a decision too: the research and both Hebrew talks reject babysitting an agent in an
  editor; agents run in the background and interrupt you for decisions at a few fixed gates. (repo: trove p.61 "Work in
  async interrupts", "Keep three human checkpoints, and only three") Note: his own daily routine is not in the sources
  read this run; anything specific about his day is (needs source) and goes to "What I run myself" only if he gives it.

## 2. ## From a ticket to a route (points 3, 4)
- [x] Ticket sources: options run from typing prompts with no tickets, to one backlog an intake agent fills from every
  channel, to issue-to-PR triggers, to signal-driven intake from alerts and feedback. Recommendation: one backlog, filled
  by an agent that drafts each ticket for your yes, with the ticket kept to problem, idea and direction.
  (repo: trove:cmwtqlsfo3luy0jqbrki78g8z (p.7), trove p.58 "Keep tickets to problem, idea and direction"; first version)
- [x] An agent reads each ticket and classifies it: tiny, or touching many repos and needing many checks. Each class gets
  its own workflow, with its own retries, reviewers, QA depth and model tiers. One heavy workflow wastes time; one light
  workflow under-checks big changes. (repo: trove p.54)
- [x] The class decides the route: straight to production, or through stages, and which people must step in. Joe
  Paravisini's triage agent "picks a route (small things go straight to implementation, bigger things get a spec first,
  judgment calls come to me)", and nothing proceeds until he labels it, because "LLMs are not ready to determine their own
  work". (evidence: paravisini-triage, paravisini-checkpoint)
- [x] Recommendation: the classifier sets the route, people are named per class, and "straight to production" is a class a
  task earns with a clean record, not a default. (repo: trove p.112 Q15; first version's merge-gates paragraph)

## 3. ## What the organisation knows (point 5)
- [x] Two kinds of knowledge: what one repo needs (how it builds, tests, why it is shaped this way) and what many repos
  share (how systems connect, company practices, research). (reuse repo-docs-vs-llm-wiki.md "Two questions hiding in one")
- [x] Options: one giant context file; a short map file pointing into structured docs in the repo; copies synced into each
  repo; a central context repo in git; an LLM wiki or curated library that every agent reads on demand. (reuse
  repo-docs-vs-llm-wiki.md "Knowledge across repos"; trove p.53)
- [x] Recommendation: repo-specific knowledge lives in the repo (a short map plus docs), and only cross-repo knowledge goes
  up to the wiki, the company's second brain. When they disagree, the repo's decision record wins, because it was
  reviewed with the code. (repo: claude-skills/drive/docs-convention.md, trove p.111 Q5)
- [x] A test the reader can run today: clone a repo into an empty folder, start an agent with no tools, and ask how to run
  the tests and what a change must pass; whatever it cannot answer is missing from the docs or belongs one level up.
  (reuse repo-docs-vs-llm-wiki.md "A test you can run today") Link: /developer/blog/llm-wiki-source-of-truth/ (published).

## 4. ## Writing the plan, and who attacks it (points 6, 7)
- [x] The plan's structure: options are plan mode in the harness (long plans bury decisions), a decisions-first artifact
  with several options per decision, and a short plan keyed to architecture docs. Recommendation: decisions first, each
  with a measure and a review date, and a validation section before the steps. (repo: trove p.111 Q7; first version)
- [x] Who critiques it, and with which models: devil's-advocate agents, reviewers with no conversation context (one checks
  the plan against the code, one looks for what is missing), a reviewer from another model family; cap the rounds at two
  or three, and write your own critics instead of importing a generic pack. (repo: claude-skills/drive/plan-review.md,
  trove p.57; first version)
- [x] When critique ends: the plan-writing session must answer every rejection, each with a fix or a reason; then a
  decision whether a human steps in before execution, which the task's class sets (a small fix may go on; a feature waits
  for a yes). (yotam-core-points.md point 7; repo: trove p.61 three checkpoints, intake, plan and pull request) The
  "answer every rejection" rule is his point; the sources read show the reviewers' side ("a finding or clear, because"),
  not the writer's: (needs source) if it must be described as something he runs.

## 5. ## Executing, and knowing it was done right (point 8)
- [x] Execution options: one long session that plans, codes and reviews (simple, grades its own work too kindly); a
  workflow that gives implementer and reviewer fresh context each; capped retries with escalation to a stronger model and
  then a person. Recommendation: a workflow with fresh context per role and capped retries, cheaper models for the
  implementation itself. (repo: trove p.60 "Use the smallest model that does the job"; first version)
- [x] Review parameters differ by task type: narrow lenses grounded in your own practices, weighted by the task (a design
  task weights design over other things; his example). (repo: trove p.57 "Review with several narrow lenses";
  yotam-core-points.md point 8)
- [x] Who reviews: a reviewer from another model family avoids self-preference; a same-family reviewer in a fresh context
  is cheaper. State the trade-off both ways and say it is being measured, not settled. (repo: trove p.57, trove p.111 Q11)
- [x] How you know the code was really done right: a check must exist, and fail, before the work; holdout checks the
  builder never sees; a guard on edits to existing tests. Spotify: "a PR that passes CI but is functionally incorrect"
  is "the most serious error". (repo: claude-skills/drive/red-first.md, trove p.111 Q13; evidence: spotify-ci-wrong)

## 6. ## Tests, CI and a preview (points 9, 10)
- [x] Tests from unit to integration: write them before the implementation so the agent has a target, then prune.
  Agents write tests freely; many restate the code or exist only to pass the agent's own gate. Add a prune step at review
  that removes duplicates and tests that restate the code, and keep end-to-end checks as the gate: unit tests are
  scaffolding, not proof. (repo: trove p.56; reuse software-factory-beyond-the-core.md "Agent-written unit tests as proof")
- [x] One verify command per repo (lint, tests, build, in that order; it fails when zero tests ran), run the same way by
  the agent, by CI and before a commit. (repo: trove p.111 Q12, trove p.114 repo kit)
- [x] After CI passes: deploy the pull request to a preview environment and run end-to-end tests there, with Playwright
  or an alternative, one walker per user journey, a pass counting only with a screenshot or output as proof.
  (repo: claude-skills/drive/pr-qa.md; trove p.13 option E)

## 7. ## Deploy, roll back, verify (point 11)
- [x] Say first that this is the thinnest part of the research: deploy is the least mature station in every source.
  (repo: trove p.69 "p. 19 (§13 deploy and release; deploy is the least mature station)")
- [x] Options: merge equals deploy with automatic rollback on a health check; feature flags and progressive rollout;
  a human-gated release tied to the reviewed commit. Recommendation: merge equals deploy only where rollback is one
  command and has been rehearsed; risky behaviour behind a default-off flag; a human gate where a bad release has standing
  consequences. (repo: trove p.69 Rules 1, 3, 4; trove p.112 Q28; first version)
- [x] Verify the deploy: a release gate is the verify passing plus the site's health check answering; then a watch for an
  agreed window. His point goes further: a QA agent walks the live site's basic and important functions, and only then
  is it a success. (repo: trove p.69 Rules 1, 5; yotam-core-points.md point 11) Note: a QA agent on production after
  deploy is his recommendation; the sources read describe a read-only status watch, not a QA walk of production.

## 8. ## Records, and a baseline (points 12, 13)
- [x] Document every task so each part can improve: a folder per run with a journal (stage, model, duration, verdict,
  every human intervention) and a summary; a retro that turns your corrections into proposed changes to rules, skills and
  checks, applied only on your yes; each decision kept as a record with a measure and a review date, read daily, weekly
  or monthly. (repo: trove p.112 Q17, Q18; claude-skills/drive/retro.py; reuse beyond-the-core "Run records")
- [x] Measure before you change: a baseline of what matters, so you can judge progress, efficiency and the factory's place
  in the company. The research's three numbers: minutes per merged pull request, revert rate after two weeks, dollars per
  merged pull request. Last on his list, first in time. (repo: trove p.60; yotam-core-points.md point 13)
- [x] Close the body with his line: each team works these out for itself; not every component is critical; skip or adapt
  what you want. (yotam-core-points.md, closing line)

## 9. ## Build your own with the builder
- [x] What it is: a generic builder that collects the research with a basic analysis: 25 components and 105 decisions,
  each with its options and a recommendation; anyone can load their own system and get suggestions. Not everything is
  critical: skip or adapt. (repo: artifacts/.../index.html "How to use this", data.json meta; yotam-core-points.md "On the
  builder")
- [x] Screenshot 1, Your system: copy one prompt into Claude Code or your own agent, run it in your repo, paste the JSON
  back; every decision then shows what you have today. (`/media/software-factory-core-components/<your-system>.webp`,
  made by plan step 4; repo: index.html step 2)
- [x] Screenshot 2, choosing a decision: four tabs per decision (understand the recommendation, choose or write your own
  or skip, do it, measure it); picks are saved in the browser. (`/media/software-factory-core-components/<choose>.webp`;
  repo: index.html step 3)
- [x] Screenshot 3, Export and Hand to agent: Export JSON keeps your picks; Hand to agent gives a factory.yaml and a brief;
  paste the brief into Claude and ask it to build your own factory. (`/media/software-factory-core-components/<export>.webp`;
  repo: index.html step 4)
- [x] How to copy it: open the public link and copy the builder to your own account, then fill it in and hand the brief to
  Claude. Exact wording waits for the public link (Yotam republishes it from his personal account and sets it public;
  plan Q3). (needs source: the public URL and the copy step as it appears to a logged-out reader)
- [x] A factory CLI package: [placeholder for the package name and install line Yotam will give]. No claim about what it
  does until he names it. (needs source)

## 10. ## What I run myself
Under 400 words; ends with a link to How I work at `/developer/how-i-work/`. Every claim from the Trove reference book or
his repo, stated as it is today.
- [x] Where: an always-on dev server with herdr panes, besides the laptop. (repo: trove p.13) No host names or addresses.
- [x] Tickets: GitHub Issues in each repo plus one Project board (Todo, In Progress, Done), opened by a /ticket skill from
  one sentence, body problem, idea and direction only; moved off Linear on 2026-12-01 (say "moved off Linear" only if he
  wants the history; otherwise state the current setup). (repo: claude-skills/drive/ticket/SKILL.md, trove p.114 ADR 0008)
- [x] Classification and plans: /drive sizes each goal into a kind (answer, direct edit, bug fix, feature, new system,
  refactor, docs research) that sets the planning and the proof; plans are decisions first, each with a measure and a
  review date; two reviewers with no conversation context attack the plan before he sees it. (repo:
  claude-skills/drive/SKILL.md, trove p.111 Q7, claude-skills/drive/plan-review.md)
- [x] Review: a fresh-context reviewer from the same model family by default; a reviewer from another family for
  security-sensitive paths (auth, secrets, migrations, deletions) or diffs of 500 lines or more; a four-week side-by-side
  decides whether that holds. (repo: trove p.111 Q11, code-review-x/SKILL.md)
- [x] Verify: one verify script per repo, run by the agent, CI and pre-commit; holdout checks for new systems and
  refactors; a guard on edits to existing tests. (repo: trove p.111 Q12, Q13, trove p.114 repo kit)
- [x] Merge and deploy: every merge waits for his go-ahead; auto-merge classes (docs only, tests only, small code) exist
  and are all switched off; merge equals deploy on the two Vercel repos; on trouble the rollback command is printed, never
  run, and rollback has not been rehearsed yet, because rehearsing it deploys. (repo: trove p.112 Q15, Q28,
  claude-skills/drive/merge-classes.json, trove p.69)
- [x] Records: every run writes a journal and a summary; a retro proposes changes from his corrections and never edits;
  decisions are records the weekly mirror reads. (repo: trove p.112 Q17, Q18, claude-skills/drive/retro.py)
- [x] Baseline: chosen (replay four weeks of history), not computed yet, due 2026-12-29. Say it plainly: the part he
  recommends first is the part he has not finished. (repo: trove p.115) Note: the review date is the record's; drop the
  date if R-DW-03 (no dates told as news) should win.
- [x] Close with the link to How I work for the commands and the setup. (/developer/how-i-work/)

## Not in this article (for Yotam to decide)
- The first version's "How to tell your core is ready" checklist and its link to the next post: cut here, since point 13
  (baseline) and the builder now close the body. Keep one line pointing to the next post only if
  `software-factory-beyond-the-core` stays a separate article (it repeats sections 1 and 8 of this outline).
- The draft `repo-docs-vs-llm-wiki` is not published, so section 3 does not link it until it is.

## Approval
- Approved by Yotam in chat, 2026-12-03 ("approve and just pick whatever you think"). Calls made for him: see the plan, Step 7.
