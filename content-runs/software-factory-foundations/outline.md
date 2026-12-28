# Outline: software-factory-foundations (English, developer article, series opener)

Thesis: `thesis.md` (verbatim in the opening paragraph). Order follows `voice/developer.md`: the reader's problem →
thesis → what the term means → his ten components, each with what the research says and what he runs → verdict → next.
Approval: all claims approved by delegation (Yotam, 2026-11-26: "אל תשאל אותי כל רגע שאלות, רק תעשה לי את השלב
הסופי"); they wait for his review in admin.
(diagram: activity flow of the ten parts with the feedback loop back to the start; a text block, phone-width.)

## Claims
- [x] **C1.** Reader's problem: everyone is talking about software factories and levels of autonomy; the temptation is to assemble the line before the parts work. *(sources 3, 4)*
- [x] **C2.** Thesis, verbatim; this opens a short series from my research. *(thesis.md; idea.md)*
- [x] **C3.** What the term means: a line of stations that hand each other an artifact, humans at a few gates; the bottleneck moves from code to review to verification to deciding what to build. *(Trove pp. 2, 5; source 5)*
- [x] **C4.** Diagram of the ten parts and the loop. *(idea.md list)*
- [x] **C5.** Task definition and intake: a task says problem, idea, direction and how it will be checked; where tasks come from matters as much. In my setup /ticket shapes the task, but it is the only intake: tasks come from me, not yet from the field. *(repo: ticket/SKILL.md; Trove pp. 7, 42)*
- [x] **C6.** Planning attacked from several aspects before execution: two zero-context reviewers; the lead verifies each finding; cap the loop. *(repo: drive/plan-review.md; Trove p. 42)*
- [x] **C7.** Building with method, not one prompt: depth follows the kind of work; the lead does not write product code; a check must fail before the work. *(repo: drive/SKILL.md, drive/red-first.md; Trove p. 11)*
- [x] **C8.** Review against project and world standards: the opposite harness reviews; findings become project rules only on my yes. *(repo: code-review-x; Trove p. 17)*
- [x] **C9.** Testing from unit to integration and QA on a preview: agent unit tests are weak proof; QA walkers on the preview; PASS needs proof. *(repo: drive/pr-qa.md, verify; Trove p. 16; source 8)*
- [x] **C10.** Deploy, post-deploy check and incidents: the research calls deploy the least mature station; my watch reads status only, my rollback is manual, no agent re-walks every feature after release. Stated as gaps. *(Trove p. 19; repo: drive/watch.md)*
- [x] **C11.** The feedback loop, the one he calls most important: every intervention is a bug report on the factory; my review findings turn into rules; the research says it is the step most teams skip. *(Trove pp. 3, 22; repo: rules_from_findings.py)*
- [x] **C12.** Verdict and next: an honest scorecard of my own parts, a question list the reader can use on theirs, and what the series covers next. *(from C5-C11)*
