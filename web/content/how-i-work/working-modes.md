At 14:53 the review came back `review: invalid`.

The goal was three guards on a book-index script. Tasks 1 to 3 had passed their checks and Task 4 had run the full test suite. The only thing left was the cross-harness review: Codex reading the whole diff that Claude had written. Codex had hit its usage limit and returned nothing.

The lead, the main Claude session that runs the goal and hands steps to subagents, wrote: "I'm not counting that as a pass." Then it stopped and asked me what to do.

That refusal is one line in a skill I wrote, `/drive`. It's there because of an earlier miss.

My review tool had re-reported the same two stale findings on every run. So "no new findings for my files" looked like a clean pass. It wasn't a review at all, and an importer shipped with three serious (HIGH) defects. A direct Codex review scoped to those files found all three.

## The heavy flow I stopped using

Before `/drive` I had `/work`, a full process machine: intake, explore, plan, label, isolate, build, verify, govern, publish, observe. A second layer labelled each task, ran it through custom executors, and kept a ledger of runs and leases.

Its code passed its tests. I hadn't asked whether it passed more than plain Opus would.

So I measured. Each way of running a goal is an arm: `/work`, Opus alone, Opus plus one Codex review. Each arm was scored on hidden tests, tests the agent never saw, so it couldn't write code to fit them.

The first trial was four real bugs. Every arm passed the hidden tests. `/work` took 149 minutes and $14.88. Opus alone took 7 minutes and $2.46. Opus with one Codex review took 27 minutes and $6.30.

Where did the time and money go? Over 32 `/work` runs, mostly into the lead's own context: a fresh session started near 105,000 tokens, and seven runs stacked in one session went from 199,000 to 920,000.

That first trial was one run per cell, a cell being one arm on one goal, so I didn't trust it yet.

## A trial I wrote down before I ran it

For the second trial I pushed the protocol before any measured run, so I couldn't move the goalposts.

The win rule was fixed up front. A lighter arm replaces `/work` on a goal only when three things hold. Its hidden-test pass rate is at least as good. Its average number of HIGH findings from a blind reviewer is no worse. Its median minutes or dollars are lower. And it has to win on both goals.

Two goals, four parts each. Four arms. Two runs per cell: sixteen measured runs plus one retry, $48.20 spent against a $150 cap.

A negative control, a diff that changes nothing, failed the hidden tests, so the scorer could tell work from no work.

Every arm passed 8 of 8 hidden tests. The medians:

| Arm | Goal 1 min | Goal 1 USD | Goal 2 min | Goal 2 USD |
|---|---|---|---|---|
| `/work` + its labelling layer | 34.5 | 5.01 | 19.5 | 3.17 |
| Opus alone | 13.4 | 2.91 | 11.5 | 1.74 |
| Opus + Sonnet/Haiku subagents | 34.1 | 2.43 | 10.7 | 1.24 |
| Opus + one Codex review | 12.4 | 1.96 | 17.5 | 1.93 |

The only HIGH finding in the whole trial was against `/work` itself: a streaming change that could block the exit path.

All three lighter arms met the rule on both goals. `/work` took up to 2.8 times as long and cost up to 2.6 times as much.

Every arm scored 8 of 8, so the quality comparison rests on one blind reviewer and two runs per cell. Unattended runs past about 30 minutes, remote panes and parallel work across repos were not tested. I called it consistent evidence, not proof.

It was enough. The next day I retired `/work`. The line in my CLAUDE.md, shown below, rounds the result to "equal quality at 2-3× the time and cost". My journal says: "a pre-registered trial with hidden tests settled in one evening what months of process tuning could not."

## What I kept

In the spec I put it this way: "the point of this skill was to only have an orchestrated system when I give it a goal. It starts with the brainstorm and plan using superpowers, and between each step, it needs to have some success criteria so I know it passes. I would have visibility into what is going on."

And: "I didn't want anything so sophisticated."

One part of that first quote no longer holds. On 17 November 2026 I replaced the superpowers brainstorm and plan with planning written into `/drive` itself, and kept superpowers only as the comparison arm of a trial. The nine stages below describe it as it is now.

Four things stayed, because nothing in the trials argued against them: a human approves before code is written, every step has a runnable check, the lead re-runs those checks, and one review comes from a different model family.

Everything else went: the stage machine, the labels, the ledger, the leases and the custom executors.

For everything small there is no skill. In my CLAUDE.md, which loads in every session:

```markdown
- Default is plain Opus. A question, a one-line diff or a one-sentence goal is answered inline.
  (`/work` and `/task` are retired, 2026-10-20: trials showed equal quality at 2-3× the time and cost.)
- A goal: run `/drive <goal>` (size → ground → brainstorm → plan with checked steps → build → verify → review).
```

## How I built /drive

**The spec and the plan came first:** what to keep, what to drop, and build steps that each had a check.

**The first version was one skill file** that reused the superpowers plugin and my review skill. A second commit gave it one exit, a model tier-up on the second fix round, and a cap on review rounds.

**Then I reviewed the skill itself.** The plan approval wasn't a hard gate yet, and small kinds of work still carried too much ceremony. Both got fixed.

**On 17 November 2026 I refactored it so the lead writes no product code.** In one trial run a more expensive lead model had used 20.8 million tokens against 16.3 million for its subagents, and made 25 edits against 15, and nothing in the skill forbade it. Now the lead sizes, asks, plans, briefs, verifies, reviews and closes, and another agent builds. The same change replaced the superpowers planning with six moves of my own, and removed the run budgets, because no budget file had ever recorded a measurement.

**Tests check the text.** The first version had 28 tests that read the skill file: only a person can start it, the body stays within 150 lines, no home-directory paths, and the nine stages, seven kinds of work and model names are all there. Today contract tests do that job: the file stays within 200 lines, and the lead rule, the `exec-run` wiring, the native planning and the removed budgets are pinned. I re-ran them on 18 November 2026, first that one file and then the whole folder of skill tests:

```text
15 passed in 0.03s
252 passed in 39.03s
```

**A smoke test checks the cheapest path:** a plain question should be sized as an answer and stop. Run headless again on 18 November 2026 with a Haiku model, it took 5 seconds and printed:

```text
/drive · Size: kind=answer; writes=no

4
```

**Then real goals, the next day.** One of them is the run at the top of this page.

## Nine stages, and where they came from

`/drive` prints `/drive · <Stage>: <one line>` each time it enters a stage, so I can see where it is.

**Size.** It names the kind of work (`answer`, `direct-edit`, `bug-fix`, `feature`, `new-system`, `refactor`, `docs-research`) and whether it writes files. I didn't want a plan and a review for a one-line change, so an `answer` or a `direct-edit` closes in one line. For every other kind it also prints a Scope line, `delegate` or `fleet`. Fleet is for four or more workstreams, work over about two hours or unattended, or several repos; it has its own board and keeps every gate below.

**Ground.** In a git repo it first runs a base check: is my branch behind origin, and is another live Claude session working in the same worktree? A stale base or a second session in the same worktree stops the run until I rebase or move. Then it reads my notes before planning, because that's where my measured lessons live. If the notes library is signed out it says so and goes on.

**Brainstorm.** Only for a feature, a new system or a refactor, where the direction is still open. It is four of my own planning moves. Read starts two read-only subagents in parallel: one collects what current research and strong engineering teams say, the other the code and official docs the goal touches, each fact with a file and line. Scope is one question: which parts does the goal touch, and what is out of scope? Ask puts each open decision to me in rounds, with a recommended answer worded so that "yes" accepts it. A fact is never asked of me, because the repo or my notes can answer it. Challenge runs once and writes down the simplest version that would meet the goal, and what would make the plan wrong.

**Plan, and gate one.** The lead writes the plan itself, with two more moves, Write and Attack. Every step carries an `executor:` line (`auto`, a named subagent model, or `lead`) and 2 to 5 checks. Every part of the goal maps to a step, so nothing shrinks quietly and nothing creeps in. A script, `plan-lint.py`, checks the plan's format first. For a feature, a new system or a refactor, two Sonnet subagents then read only the plan file and the repo, with nothing from the conversation: one checks the plan against the code, the other looks for what is missing. The lead checks each finding against the code before I see it. Decisions that need my judgement go on a plan page, a private page of question cards and preselected defaults; my answers are read back into the plan. Then it waits for me. Approval stays my explicit yes in chat plus a commit of the plan file. My notes say to put the human approval before code is generated, not after.

The check rules each came from a check that lied. A `grep` with `\|` passed in my interactive shell and failed under macOS `/bin/sh`. The lead had to send the step out three more times, 174,675 tokens against a 150,000 budget. So checks are POSIX shell, run exactly as written.

A Codex worker once shipped an invented output style with every check green, because the checks only tested that files existed. So a "something exists" check now pairs with a count or an absence check.

A check can pass, fail, or be invalid when the check itself couldn't run. Invalid never counts as a pass. That's the rule the lead applied at 14:53.

**Checklist.** At approval the lead records the commit it started from, the base sha, as the first item. The review diffs from it. Then it creates one task per plan step, carrying the plan's path and the step's check lines copied word for word. When the lead marks a task completed, a hook runs those checks and refuses the completion if one fails.

**Build.** (The text below is the design as of 18 November. Today Codex, Antigravity or Claude builds on my personal account, Cursor only reviews, the work account builds on Claude, and the terminals are hc terminals, not herdr panes.) The lead writes no product code. A step marked `executor: auto` goes through one command, `exec-run`. It asks a picker, weighted in one config file, for an engine (Cursor with a Grok model, Antigravity with Gemini, or Codex), starts it in a herdr pane, sends the spec, runs the step's checks and closes the pane. One call runs one engine and never falls back by itself: if it fails, the lead re-runs it with another engine or hands the step to a Sonnet subagent. Read-only steps go to a subagent. Every agent call names its model: Haiku for mechanical edits, Sonnet for implementation and judgment, Opus for planning and hard calls. Steps that write the same files run one at a time, and two agents never share a worktree. I removed the run budgets and the limit of three parallel agents. What stayed: two fix rounds, two review rounds, a cap of 60 agents on any Workflow script, and the task gate.

**Verify.** A subagent once reported 35 replacements, a clean build and 25 files changed, and had changed nothing. So the lead re-runs the checks and reads `git status` and `git diff --stat` itself, and `exec-run` exiting 0 is not evidence either. A done claim also quotes one read-back of what the step produced; an exit code alone never counts. For a feature, a new system or a refactor, a scope check compares the files the plan named with the files that changed, and an unplanned file is reverted or justified in the plan where I can see it.

**Review.** (Today the default reviewer of a diff Claude wrote is Codex, with Cursor and Antigravity as fallbacks.) One review of the whole diff from the base sha, by the other model family. Only CRITICAL and HIGH findings get fixed, in at most two rounds. The cap came from two pull requests that took 7 and 10 review rounds. If a round after the first finds a new CRITICAL or HIGH, the verdict is `REDESIGN`: the lead stops patching and goes back to Plan for that component. A reviewer in the writer's own model family is refused, and when the usual reviewer is out of quota the review script takes another family as the reviewer.

The whole-diff rule came from a build where every part passed its own review and the assembled result was still wrong. And findings repeated word for word mean nothing was reviewed. That's the rule the importer taught me: the same two stale findings, run after run, had passed for a review.

**Close, and gate two.** I confirm the result matches what I meant, which is a separate check from whether it's correct. A deploy or a message waits for my go-ahead each time, and so does a push, except in my own repos, where a `/drive` run may push its own branch, open its pull request and merge it when the merge gate allows. In a repo with a remote the branch then goes up as a pull request, a draft only when the plan says so, whose body must have Testing, Risk and How to revert filled in. The lead removes the worktrees it created and ends with Done and Next.

## One real run, start to finish

This run is from my public `academic-writer` repo, on a branch that builds an index for a book. The branch and the plan lived in a local worktree, so I don't link them. A previous review had left three HIGH findings open. This run used the first version of `/drive`, from 21 October 2026; the section after it says what has changed since. I typed:

```prompt
/drive Fix the 3 open high-severity edge cases on feat/book-index, keep the 1472 tests green, and audit the 16 index-run folders.
```

**14:09, Size.** `/drive · Size: kind=bug-fix; writes=yes`. It read the review file first.

**14:10, Ground.** A read-only look at the work folders. The three findings: a resume could overwrite later table-of-contents edits, a refetch could leave a stale index, and two applies could run at once.

**14:11, Brainstorm.** The skill leaves bug fixes out of this stage, but the lead loaded it anyway and closed it in one line: "The goal is fully specified (three named findings), so brainstorming reduces to a small change with no open questions."

**14:14, Plan.** The lead wrote a short plan inline, which is what the skill says a bug fix does. Three minutes later a rule from outside the skill required the `superpowers:writing-plans` format. That rule won: the lead withdrew its approval request and rewrote the plan. Plan two had five tasks and a plain-words summary on top. Two of its checks:

```prompt
- [ ] **Step 5: Prove the guard matters.** Temporarily make the new check always pass; run `-k "edited_after"`; expected FAIL; restore the check (use a temporary edit, not `git stash`); rerun; expected PASS.
```

```prompt
- [ ] **Step 1: Build and light gates.** Run `npm run build && python3 scripts/gen-guide.py --check && bash scripts/check-no-private-refs.sh && python3 tests/test_plugin_structure.py`; expected: exit 0.
```

The first is the bug-fix proof: break the fix on purpose, see red, restore, see green.

**14:40, gate one.** I answered "yes, run it". The base sha went on the checklist.

**14:41, Build.** Task 1 went to a Haiku subagent. The plan sent all three build tasks to Haiku and kept Sonnet only for a second fix round, if one was needed.

Tasks 2 and 3 waited "because they edit the same file". The brief it sent is below; its `Co-Authored-By` line is a fixed commit template, not the model that ran:

```prompt
Goal (one line): make `book_index.py apply` refuse instead of damaging a Trove book; you implement Task 1 only: bind the index files to the fetched snapshot.

Work in <worktree> (a git worktree on branch feat/book-index; do not cd elsewhere, do not use git stash, do not push). Read Task 1 in docs/superpowers/plans/2026-10-21-book-index-high-fixes.md (also its Global Constraints) and follow its steps 1-6 in order, TDD: fixtures first, failing tests, run to see them fail, implement, run the whole file, commit.

Files you may change: src/scripts/book_index.py and tests/test_book_index.py only. Existing code: cmd_fetch (~line 140), cmd_assemble (~264), cmd_render (~354), cmd_apply (~397). Tests use a fake trove executable via TROVE_BIN (see `_stateful`, `_workdir`, `_apply` in the test file); never call the real `trove`. Match the surrounding code's style and comment density; no new inline thresholds.

Commit message: `book_index: bind index files to the fetched snapshot (review r3 HIGH 2)` followed by a blank line and these two trailers exactly:
Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
Claude-Session: <session-url>

Constraints: do not touch plugins/; do not run the full test suite (only `python3 -m pytest -q tests/test_book_index.py`).
Return: the commit sha, the output of the last pytest run (pass count), `git diff --stat HEAD~1`, and any unresolved questions.
```

**14:43, Verify.** "Not taking the report as evidence. Re-running the checks myself." The command it ran:

```bash
git status --short; git log --oneline -2; git diff --stat <base-sha> HEAD; python3 -m pytest -q tests/test_book_index.py 2>&1 | tail -3
```

All 28 tests in `test_book_index.py` passed, and only the two allowed files had changed.

Task 2 followed at 14:45. The subagent reported that one of three new tests failed before the fix, which is the red-then-green proof. The lead's own run showed 31 passing and a clean tree. Task 3 at 14:47: 34 passing.

Task 4 at 14:48 ran the build, the gates and the full suite.

**14:53, Review.** The lead's briefing for the reviewer says to ignore every earlier finding:

```prompt
# Review briefing: book_index.py, three guards (branch feat/book-index)

Base: fd77686. Commits d033538, 3dba375, e922646 and fb148be (plugin mirror rebuild; skip plugins/ except as a mirror of src/). Review the whole diff fresh and ignore every earlier finding.

What was built, all in src/scripts/book_index.py with tests in tests/test_book_index.py and one sentence in src/skills/index/SKILL.md:
1. Snapshot binding: fetch stores a sha256 of pages.json as meta.snapshot and deletes the derived files (DERIVED); assemble writes derived.json {snapshot, partial}; render and apply refuse when derived.json is missing or bound to a different snapshot, and apply refuses a partial index.
2. Resume guard: after the append, apply records the live ToC as tocKeyAtAppend in apply-checkpoint.json; a resume proceeds only when the live ToC equals that record, the ToC before the apply, or the merged ToC.
3. Lock: apply runs under a non-blocking fcntl.flock on <work folder parent>/.book-index-<book>.lock, and re-reads the page count right before the append.

Focus: whether each guard can still be bypassed or can wrongly block a legitimate flow (a fetch that fails part-way, an interrupted apply followed by resume, a crash between the append and the checkpoint write, a lock file left by a crash, a dry run), data-loss risk in apply, and the plugin conventions in CLAUDE.md (thresholds in thresholds.json, writes only inside the project/plugin data). Known and accepted: work folders made before this change have no snapshot and must be fetched again; two work folders for one book under different parents are not locked against each other (documented in SKILL.md).
```

That's where Codex ran out of quota, the result was `invalid`, and the lead refused to count it.

**19:05.** I came back and wrote "continue without codex - use sonnet". My review skill picks the reviewer from who wrote the diff, so the lead named Codex as the writer to get Claude, and said this was "not an independent AI family".

**19:06.** PASS, no CRITICAL or HIGH, so no fix round. One MEDIUM and four LOW became follow-ups. The MEDIUM was real: if the fetch crashes after writing `pages.json` but before `meta.json`, the old snapshot stays with the new pages.

**19:11, gate two.** "yes, signed off". The full suite: 1487 passed, 0 failed, up from 1472. Nothing pushed or merged.

Thirteen minutes from my approval to the review, seven of them building. Then four hours and eleven minutes of waiting, on a quota and on me.

## What held and what didn't

What held: per-step checks, re-run by the lead. It refused a Haiku report as evidence three times.

What didn't: an outside rule and the skill disagreed about bug-fix plans, which cost a rewrite. The review depends on someone else's quota, and when that ran out the work sat idle until I answered. The fallback review is same-family. And tasks that edit the same file run one after another.

Some of that has changed since. The plan-format conflict is gone, because the lead no longer loads the outside planning skill. The quota problem has a way out: the review script takes a `--reviewer` option, and in the runs of 17 November I used Antigravity's Gemini when Codex was out of quota. That run also taught me to keep one reviewer per diff, because switching reviewers between rounds rewords old findings as new ones and can trip `REDESIGN`. Tasks that edit the same file still run one after another.

## Do I still use it

I always use `/drive`. It is the flow I run for every goal; plain Opus answers questions and one-line changes. It replaced `/work` and `/task` on 2026-10-20, after the trials showed equal quality at 2-3× the time and cost.

I counted the `/drive` commands in my Mac transcripts on 18 November 2026: it was started 118 times in 109 sessions across my two Claude accounts, since 20 October. This time I did not classify them by kind.

What I don't have is a measured benefit for `/drive` itself: no time or cost for its runs against the trial numbers. I keep it for the trial behind its parts, and because in the run above it caught an invalid review I might have read as a pass.

Since 17 November its planning part has a trial of its own: my six moves against the superpowers brainstorm and plan. It is scored on how often the plan changes after approval, CRITICAL and HIGH findings in the first review round, questions I am asked, and tokens spent before approval. The native arm had 3 of its 3 runs and the superpowers arm 0 of 2. On 19 November 2026 I decided that `/drive` never loads superpowers, so the comparison ended without a verdict.

## How to use it

`/drive` is one Markdown file, a skill, and the idea is what travels. Around it you need Claude Code and a coding agent from another model family for the review; I use the Codex CLI. The superpowers plugin is not needed: `/drive` plans with its own moves, and I have switched the plugin off. Only my unfinished comparison called it; to run one like it, install the plugin inside Claude Code:

```prompt
/plugin install superpowers@claude-plugins-official
```

Install Codex, then run `codex` once and choose "Sign in with ChatGPT":

```bash
npm install -g @openai/codex
```

### My skill file, in excerpts

These are excerpts of my own `SKILL.md` as it stands on 18 November 2026, copied as they are. I left out what names my private tools or my work: the Ground and Close stages, the checklist details and fleet mode. "Yotam" is me. The top of the file. Since 9 November 2026 it has no `disable-model-invocation` line, so the model can start `/drive` as well as I can:

```markdown
---
name: drive
description: "Drive one goal from brainstorm to a reviewed, checked result: size it, ground it in the knowledge store, plan with success checks, build through subagents, verify, review once, close. Start it with /drive <goal> (Yotam or the model)."
---

# drive

`/drive <goal>` takes one goal through nine stages and shows each one. When you enter a stage, print `/drive · <Stage>: <one line>`.
Stage names, in order: Size, Ground, Brainstorm, Plan, Checklist, Build, Verify, Review, Close. Say each gate out loud when you reach it.
```

The lead rule, which the 17 November refactor added:

```markdown
## You are the lead

This holds whatever model the session runs. You size, ground through subagents, ask, write the plan and the briefs, verify by
running checks, review and close. You write no product code: the one edit you make yourself is a `direct-edit` (a diff that fits in
one sentence). A directed lookup (you know the file or the command) stays inline; reading across many files goes to a subagent. Plan
commits, verification and synthesis are yours (`executor: lead`). Another agent builds everything else, and when a build fails you
brief a fix; you never fix it yourself.

Set `model` on every Agent call. Workers are never Fable; the lead is whatever model the session runs.

| Model | Use for |
|---|---|
| `claude-haiku-5-5` | mechanical edits |
| `claude-sonnet-5-5` | implementation, judgment, review |
| `claude-opus-5-5` | planning, synthesis, hard calls |

A worker gets a brief, not the plan: the goal in one line (against drift), the files with line numbers, the exact change, the step's
checks, the constraints and the relevant store findings. It returns the result, the evidence (check output) and unresolved questions.
A brief to an external executor also says: run no shell commands, make the edits, reply with a summary. Subagents run in the
background and show in `/tasks`; run long commands in the foreground in slices of about 10 minutes; do not use `claude --bg`.
```

Size decides how much ceremony a goal gets:

```markdown
## 1. Size

Pick one kind of work and say it in one line, exactly:
`/drive · Size: kind=<kind>; writes=<yes|no>`, where `<kind>` is one of `answer`, `direct-edit`,
`bug-fix`, `feature`, `new-system`, `refactor`, `docs-research`. Classify inline, with no subagent.

| Kind | Planning | Proof of passing |
|---|---|---|
| answer (no code needed) | none, answer inline | none |
| direct-edit (the diff fits in one sentence) | none, edit inline | one command |
| bug-fix | short plan, 1-3 steps | a new test fails before the fix and passes after; revert the fix to confirm |
| feature (direction set) | brainstorm, full plan | step checks plus the existing suite; when it changes runtime behaviour (a server, CLI, UI, scheduled job), one check against the running system, written at plan time |
| new-system (open direction) | brainstorm, full plan | step checks plus one live run of the behaviour |
| refactor | brainstorm, full plan | the existing suite passes unchanged |
| docs-research | short plan, 1-3 steps | each claim checked against the source, with file:line |

`writes` says whether the work changes files or only reads; a read-only agent never gets a fix to make. When a goal mixes kinds,
take the heavier kind.

An `answer` or a `direct-edit` skips brainstorm and plan: answer or edit inline, run the one check, say that no plan was needed.
An `answer` ends after the answer: no Close stage, no sign-off, no `/close` or `/clear` suggestion. A `direct-edit` changes files,
but its diff is one sentence, so it skips the whole-diff review, runs its one check and closes in one line (what changed, the check
result). No ceremony for small work.
```

Planning has its own file, `planning.md`. Its opening and its Challenge move:

```markdown
# Planning: six moves (stages 3 and 4)

Loaded from SKILL.md stages 3 and 4. Brainstorm is Read, Scope, Ask and Challenge; Plan is Write and Attack. You run
every move yourself except Read and the hypothesis checks, which subagents do. The plan is yours to write; nobody else
drafts it.

## Challenge
Once. For `new-system`, first list wild ideas (anything plausible, even unlikely); Yotam picks which ideas get a
check. Its result is one `## Decisions` bullet that passes lint: "Challenge: <what the plan does>. Alternatives: <the
simplest version that meets the goal>. Consequences: <what would make this plan wrong, and what changed or why nothing
did>."
```

Plan and its check rules:

```markdown
## 4. Plan

Write the plan yourself with the Write and Attack moves of `planning.md`; `bug-fix` and `docs-research` write their 1-3 step
plan in the message, which still needs Yotam's one-line approval. Save it where the running profile's CLAUDE.md says. Every step
carries an `executor:` line (`auto`, `subagent <model>` or `lead`) and 2-5 checks (rules below). Every goal criterion maps to at
least one step: no silent shrink, no creep. On the native arm, `python3 <skill dir>/plan-lint.py <plan>` exits 0 before review; exit 2 is
`plan-lint: invalid`. For feature, new-system and refactor, run the two-lens review in `plan-review.md` before the approval question.
Plan approval is gate one: show the plan and wait for Yotam's explicit approval. If he rejects or edits it, revise and re-ask. No
build step starts before approval. At approval, commit the plan file: the commit is the approval record the gate reads.

### Success checks

- A check is a command that exits 0 for a pass, or it is tagged `manual` with what Yotam should look at.
- Use POSIX shell, run exactly as written: `grep -E`, not `\|`; a "prints nothing" check expects exit 1; a value check uses
  `test "$(...)" = X`.
- Prefer behaviour over text: running a test beats grepping source. A "something exists" check pairs with a count or an absence
  check. No check depends on a later publish step. A test suite check must show more than 0 tests collected.
- Three results, not two: pass, fail, or invalid (the check itself could not run). Invalid is reported and never counted as a pass.
```

Build, up to the Workflow rule:

```markdown
## 6. Build

`writes=no` never builds: it answers with the findings, each checked against its source. Otherwise each step runs as its `executor:`
line says. `auto` is for steps that write files (code, tests, refactors, docs); read-only steps (research, review) are `subagent`.

- `auto`: write the brief to a spec file and run `exec-run` with the step's checks (`executors.md`). Exit 0: verify it (stage 7).
  Exit 4 (no herdr pane, no git repo, a host other than mac, or `exec-pick` chose Claude): dispatch a subagent with the model it prints. Exit 1 by cause:
  the engine failed (named): re-run once with `--exclude <engine>` or a Sonnet subagent; a live pane or a locked worktree: close
  it or wait; the cap: stop. Exit 5 (checks passed, pane open or ledger failed): do not retry; close the pane, then verify.
- `subagent <model>`: one Agent call with that model and the brief, optionally through `superpowers:subagent-driven-development`
  (its per-task reviewer stays; stage 8 replaces its final whole-branch review; skip its finishing step).
- Fix rounds: round 1 is a `claude-sonnet-5-5` subagent given the failing check output and the diff; round 2 is the tier-up attempt
  (`claude-opus-5-5`). If round 2 still fails, stop and tell Yotam what failed, with the command output.
- Steps that write the same paths run one at a time. Each parallel step has its own worktree; two agents never share one.
```

Verify, up to the scope check:

```markdown
## 7. Verify

A worker's report is not evidence, and neither is `exec-run`'s exit 0. Marking a task completed runs its checks through
`hooks/task-gate.py` (`task-gate.md`); a refusal is a failed check. Where the gate is not registered (TodoWrite, no repo, or a profile
where `hooks/install.py` has not registered it), run the checks yourself and say so in one line. Either way run `git status` and `git diff --stat`, then compare the diff to what the step should have touched.
Commit any plan edit (a `scope-ok:` line) before the next completion. Outside a git repo, skip the git evidence and say so; the
checks still run.

- Read-back: a done claim cites one read-back of the produced artifact (the changed file's content, a fetched page, a tag listed by
  the registry, a row read from its store) and quotes that line in the close. An exit code, a job's "success" or an API-reported sha
  alone is never evidence.
- A check fails: brief a fix round as stage 6 says.
- Review exit 3 (`REDESIGN`: a review round after the first found a new CRITICAL or HIGH): do not start another review round; return to
  Plan for that component, then `run.sh --reset-rounds --base <sha recorded at plan approval>` with the same pathspec as the reviews. A done claim after any review round quotes the re-review verdict line.
- Drift: if the work no longer fits the approved plan, stop and re-plan; do not push through.
```

Review, the stage that refused the empty review at 14:53:

```markdown
## 8. Review

Run one review over the final whole diff, not per step, through the `/code-review-x` skill, from the worktree the build used:
`--base <sha recorded at plan approval> --briefing <a file in the session scratchpad> --json`. Omit the pathspec (review the whole
diff from the base sha) unless the diff is over the cap; then add `-- <paths>` from `git diff --name-only <sha>` plus untracked
files. The briefing names what was built, the files to review and the base, and says to ignore earlier findings. Only `--json`
defines severity (CRITICAL, HIGH, MEDIUM, LOW); summarise the findings for Yotam in the close.

- Read the new review against the previous one. Findings repeated word for word mean the scope was not reviewed: re-run with a fresh
  briefing.
- Fix only CRITICAL and HIGH findings, in up to two review fix rounds, each briefed to a builder as stage 6 says. After a fix round,
  re-run the checks, and re-review once per round. Medium and low findings go to the final message as follow-ups. If CRITICAL or HIGH
  findings remain after round 2, stop, tell Yotam, and close as `review: findings open`.
- Add a second lens (security, data or UI) only when the diff is over about 500 lines or 15 files, or touches auth, secrets, migrations or
  deletion. It is the same `/code-review-x` run on the same diff, with a briefing that names the extra lens, so one run covers both. Never
  review the whole diff again for the same lens in the same pass.
- If `/code-review-x` fails (usage limit, empty diff, error), the result is `review: invalid`. Report it in the close and never count it as
  passed.
- Outside a git repo there is no diff to review: skip it and close with "not reviewed: no repo".
- `writes=no` has no diff: skip Review and close "not reviewed: no changes". A `direct-edit` also skips Review and closes the same way, in
  one line; an `answer` ends before Close.
```

### The review skill it calls

Review calls my `/code-review-x` skill. Its script pulls review rules from my Trove library, so I don't publish it. The part of its skill file that says who reviews what, copied as it is:

The skill text below is as of 18 November 2026; the default models have changed since.

```markdown
# Cross-harness code review

`run.sh` reviews the current worktree with the opposite coding harness:

- Codex-authored work is reviewed by `claude -p --model claude-opus-5-5`.
- Claude-authored work is reviewed by `codex exec -m gpt-6.1-sol --sandbox read-only`.

## Writer selection

Selection is deterministic and, in order, uses `--writer`, then `CODEX_THREAD_ID`
(Codex), and otherwise defaults to Claude.

## Diff selection

- `--base <ref>`: reviews `merge-base(<ref>, HEAD)` against the working tree, so
  committed and uncommitted changes are both included.
- No `--base`: reviews the working tree against `HEAD`; if the tree is clean
  (ignoring untracked files) it reviews `HEAD~1`.
- Untracked, non-ignored files are appended to the reviewed diff (binary ones as
  git's binary marker); the index and working tree are not touched.
- Trailing `-- <pathspec>...` limits both the tracked diff and the untracked listing.

- Untracked files over `CODE_REVIEW_X_MAX_UNTRACKED_BYTES` (default 200000) are
  listed as `# skipped untracked (too large): <path> (<bytes>)` instead of diffed.
- A diff over `CODE_REVIEW_X_MAX_DIFF_CHARS` (default 900000) prints
  `code-review-x: diff is <n> chars (> cap); narrow it with -- <pathspec>`, exits 2 without calling the reviewer.
- An empty diff exits non-zero with a message; nothing is reviewed.

## Briefing

`--briefing <file>` embeds the lead's note (what the diff is for, what to check) in the
prompt between `BEGIN/END BRIEFING` markers. There is no default file: each review passes
its own, so a later review never inherits an earlier briefing. A missing file exits 2.
```

When the usual reviewer is out of quota, the same skill has an override:

```markdown
## Reviewer override

`--reviewer <engine>:<model>` (engine `claude`, `codex`, `cursor` or `agy`; effort is always medium) replaces the
default writer-to-reviewer pairing, for example `--reviewer cursor:grok-4.7-medium` or `--reviewer agy:gemini-4-argon-medium`.
`--writer` also accepts `cursor` and `agy`; add `--writer-model <m>` so their family is the model's family (otherwise
cursor counts as `cursor` and agy as `google`). Families: anthropic (claude, haiku, sonnet, opus, whatever the engine),
openai (codex engine, gpt*), google (gemini*), xai (grok*), cursor (composer*). A reviewer in the writer's family exits 2.
```

If you build your own reviewer, keep the rules that mattered above: the other model family, the whole diff from the base sha, a fresh briefing each time, and an empty or failed run counted as invalid.

### Making your own

Write your stages as a skill file at `~/.claude/skills/<name>/SKILL.md`, with a `name` and `description` at the top, plus `disable-model-invocation: true` if only you should start it. In a new Claude Code session, type `/<name>` and your goal.

Copy the shape, not my words: a gate before code, runnable checks per step, the lead re-running them, one review from another family. Then add a rule each time a check lies to you.

The first test I ran on mine:

```prompt
/drive what is 2+2
```

You should see `/drive · Size: kind=answer; writes=no` and no plan.

The next test in my plan was a small feature. Expect `kind=feature`, a brainstorm, a plan, a stop for your approval, then build, verify, one review and a sign-off:

```prompt
/drive add a --version flag to a tiny script, with a test
```

After that, give it real goals:

```prompt
/drive <goal>
```

**Running it in a herdr pane** (an aside, from before I moved to hc on 14 December 2026). herdr ran my agents in terminal panes. To start `/drive` in another pane I typed the line from outside with `herdr pane send-text`, then `send-keys Enter`, with no Escape first: two Escapes made the pane drop the text.

A settled pane is not proof it's done: herdr once reported "done" while Claude sat at a permission prompt.

## Testing your own process the same way

The trial method isn't a script, but it fits in four steps.

**Write the win rule first and commit it** before any measured run: equal or better hidden-test pass rate, no more HIGH findings from a blind reviewer, lower median minutes or dollars, on every goal.

**Hold the tests out** where no arm can read them.

**Run a negative control.** Score a diff that changes nothing. If it passes, your scorer is broken.

**Run each arm at least twice per goal** and compare the median minutes and dollars, not single runs.

Most of `/work` didn't survive that.

And when your own reviewer comes back empty, do what the lead did at 14:53. Call it invalid, say so, and ask.
