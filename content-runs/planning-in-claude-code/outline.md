# Outline: planning-in-claude-code (English, developer article)

Thesis (approved, goes in the opening paragraph verbatim): see `thesis.md`.
Order follows `voice/developer.md`: the reader's problem → thesis → method (how to compare) → the approaches → his
design → the trial → close. No names of thread participants; no "fails when" unless a source says it.

**Shape limits (prose-shape.mjs, English):** at most 10 headings, 12 list items, 3 tables, 1,200-3,000 prose words,
no dashes. Your structure wants a heading per approach (about 18). Decision S below.

## Decision S: headings: **S1 chosen** (Yotam, 2026-11-18: "I like S1 - go ahead"); all claims approved with it
- **S1 (my default):** 10 headings, grouping the approaches (shown below). Each approach still gets its own
  paragraph, opening with its name in bold-free plain text.
- **S2:** a heading per approach (about 20), and raise this article's limits (headings and words, ~4,500) in
  `prose-shape.mjs` as a per-item override. Your call; it changes a test gate.

## Claims

### Opening (no heading)
- [x] **C1.** The reader's problem: a plan that looks fine, then the build hits things that could have been found
  before; the planning framework costs many tokens and does not ask the questions that matter. *(source: his own
  words in idea.md, the thread's opening message; used as his experience, no other person mentioned)*
- [x] **C2.** Thesis, verbatim. *(thesis.md)*

### H1 · How to compare planning approaches
- [x] **C3.** Every approach does four things in some order: read the code, ask the human, write the plan, attack
  the plan. Compare them on: how they ask, whether they read first, how the plan is checked, how much prompt they
  load. *(source: his research page A1; needs no number)*
- [x] **C4.** Planning is cheap and pays: in Anthropic's own harness the planner cost $0.46 of $124.70; delegating
  only planning to helper agents matched delegating everything at half the cost.
  *(evidence: anthropic-cost, anthropic-total, arxiv-teams-planning)*

### H2 · Section 1: existing plugins, used as they are
- [x] **C5.** *Built into Claude Code:* plan mode (read-only, proposes, edits nothing until you approve), `opusplan`
  (Opus plans, Sonnet builds), `/batch` (plans units, then one worktree agent per unit), and the interview pattern
  (Claude asks with AskUserQuestion, writes SPEC.md, a fresh session builds). Zero added prompt.
  *(source: Trove Claude Code docs mirror pp. 14, 34, 60; Anthropic Playbook p. 16)*
### H3 · Superpowers
- [x] **C6.** Superpowers: brainstorming then writing-plans; reads first, one open question per message, a fresh
  agent checks the plan. One public comparison built the same feature both ways: both worked, same wall time,
  587.9k tokens with a light workflow against 1.477M with Superpowers, which asked 1 question to the other's 5.
  One trial, said as such. *(evidence: piacsek-tokens, piacsek-questions)*
### H4 · Spec-driven kits
- [x] **C7.** GitHub Spec Kit (specify → clarify → plan → tasks → analyze), OpenSpec (a folder per change: proposal,
  spec deltas, tasks; "fluid not rigid"), cc-spex (Spec Kit plus Superpowers; a spec PR before the code PR, gate
  hooks, a REVIEWERS.md for a 30-minute review). *(source: READMEs, sources.md 1.4, 1.5, 1.7)*
- [x] **C8.** BMAD: role agents (analyst, PM, architect) writing PRD → architecture → stories. Its cost in one
  account: a 13,397-word PRD, a 19,867-word architecture, a 43,062-word backlog; five days in, a readiness check
  found one critical omission and three major planning defects. *(evidence: bmad-docs, bmad-readiness)*
### H5 · Interview skills
- [x] **C9.** Pocock's grilling: ask every decision whose prerequisites are settled (the frontier), each with a
  recommended answer; facts go to a subagent, never to you; "Same 13 questions land in ~3 rounds instead of 13".
  *(evidence: pocock-rounds)*
- [x] **C10.** OMC deep-interview: one question at a time by default, an ambiguity score each round, challenge
  personas at rounds 4, 6 and 8; its frontier mode was "absorbed from mattpocock/skills grilling".
  *(evidence: omc-default, omc-frontier; sources.md 1.9)*
- [x] **C11.** addyosmani/agent-skills: gated spec → plan → tasks; an interview that states a guess and a confidence;
  a reviewer biased to disprove, three cycles at most. *(source: sources.md 1.10)*
### H6 · Records and discipline
- [x] **C12.** The WH(Y) ADR template keeps the decision record (stable) apart from the implementation spec
  (changing). The tank skills put behaviour before code: INTENT.md, a failing scenario, then the fix.
  *(source: cgbarlow/adr README; tankpkg pages)*

### H7 · Section 2: customized ways of work
- [x] **C13.** Interview to zero open questions, one at a time; when open-ended, the agent lists wild hypotheses
  and the human picks which to check; one agent per hypothesis checks it. *(source: the thread, no name)*
- [x] **C14.** Research and fact-check subagents write files first; the main session grills until agreement, keeps a
  decision log (ADR) with every change and why, and makes a short artifact for human judgement and taste.
  *(source: the thread; Anthropic Playbook p. 45)*
- [x] **C15.** Adversarial multi-agent rounds: one agent researches into a shared document, others review and grill
  it for several rounds; its own proponent calls it a token pump that catches what one agent misses. Separating the
  worker from the judge is "a strong lever"; which model reviews matters (Claude reviewing Codex 71.6% → 89.7%,
  the reverse 91.4% → 82.8%, on code). *(evidence: anthropic-lever, arxiv-review-claude, arxiv-review-codex)*
- [x] **C16.** The plan page method: the problem lands as a ticket; simple work gets a plan artifact in a fixed
  format, undefined work a product session first; the page shows only decisions, each as a card (Today, Why it
  matters, My pick, What we get, If we skip it), defaults preselected, answers saved in the page, a dated history;
  mockups as lettered options; then a dynamic workflow plans, builds, reviews per topic and runs agentic QA until
  every row has proof. *(source: the two artifact copies, mechanics only, no names, no links)*
- [x] **C17.** Thin homegrown skills under a running eval against a known framework; as models improve, skills are
  removed or thinned. Anthropic reports the same: scaffolding needed by one model became dead weight on the next.
  *(source: the thread; Anthropic Playbook pp. 2, 26)*
- [x] **C18.** Combinations: OpenSpec plus grilling skills; Superpowers plus Spec Kit (which is what cc-spex is);
  agent-skills as an internal base. *(source: the thread; sources.md 2.6)*

### H8 · My design: the planning in /drive
- [x] **C19.** Why: Superpowers worked but left gaps the build found, cost tokens, and asked too few pointed
  questions; I wanted it to challenge me before I challenge it. *(source: his own words in idea.md)*
- [x] **C20.** Size first: planning depth follows the kind of work; a one-sentence diff gets no plan, a bug gets
  1-3 steps, a feature or new system gets the full six moves. *(repo: drive/SKILL.md size table; drive/planning.md
  "Depth by kind")*
- [x] **C21.** The six moves, each with where it came from: Read (research and facts subagents, every assumption
  tagged proven/inferred, each inferred one checked by a small agent; from cc10x), Scope (one question; from
  deep-interview), Ask (frontier rounds with a recommended answer, no fact ever asked; from grilling), Challenge
  (once, as a decision record; from deep-interview), Write (a plan a script lints), Attack (two zero-context
  reviewers, plan-vs-code and what's-missing; the lead verifies each finding).
  *(repo: drive/planning.md Read, Scope, Ask, Challenge, Write; drive/plan-review.md)*
- [x] **C22.** The decisions reach me on a plan page: cards with the five fields, small calls as preselected
  defaults, anything touching access, data, spend or an irreversible action always a card. *(repo: drive/plan-page.md)*
- [x] **C23.** The lead plans, briefs and verifies but writes no product code. *(repo: drive/SKILL.md "You are the lead")*

### H9 · The trial
- [x] **C24.** Trial DRV-43 runs native planning against Superpowers on four numbers: plan edits after approval,
  critical and high review findings, questions asked, tokens to approval. Native needs 3 runs, Superpowers 2; today
  native has 2 and Superpowers 0, so there is no verdict yet. *(repo: drive/trials.json; drive-trial.py line output
  2026-11-18)*

### H10 · Choosing your own
- [x] **C25.** Summary of the whole move: take mechanisms, not a framework; match depth to the work; read before
  asking; ask in rounds; let a stranger attack the plan; measure before you keep it. Close with the invitation
  (thesis echo, no new claim). *(from C3-C24)*

## Revision 2026-11-18 (Yotam)
"in each of the existing plugging phases, to add URLs ... in line"; "In the phase of the customized way of work, I want a header for each method"; "In my design, don't get into much detail ... Just summarize what I have done and combine it, maybe with the trial header."
Applied: inline links on every existing plugin; one heading per custom method; C20-C24 condensed into one section "What I am trying: /drive and its trial"; the "How to compare" and section-wrapper headings dropped to stay at 10 headings. First version kept as draft.v1.md.
