---
mode: developer
type: project
title: "orchestration"
summary: "A retired Claude Code plugin that split one goal across many agents behind gates (a cost gate, acceptance criteria, three reviewers, a ten-stage lifecycle). What it is, what is checked and working in its private repository, why I stopped using it, and the gate and mutation-check designs worth reusing."
category: ai-enablement
tags: [claude-code, plugin, multi-agent, failure, software-factory, orchestration]
lang: en
status: published
outcome: failed
publishedAt: "2026-10-25"
createdAt: "2026-08-27"
updatedAt: "2026-11-04"
comments: false
source: { kind: manual, ref: "GH yodem/orchestration at 4b85cfe (private; README, src/, scripts/behavior-test.mjs); the /drive skill rule", note: "Current state, checked 2026-11-04: npm install, build and typecheck pass; behavior-test 110 passed, 0 failed; mutation check detects 3 of 3 planted breaks; claude plugin validate passes with 2 warnings. verify.sh and live runs not re-run. Trial results not re-verified (evidence folder not available). Repository is private and not linked." }
image: {"src": "/media/orchestration/cover.webp", "alt": "One sheet of paper cut into four strips, each strip lying in its own small tray in a row, with a dust cloth drawn halfway over the last two trays", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): orchestration\nCentral idea: A Claude Code plugin that turned one goal into a multi-agent breakdown (classify, work, verify, synthesize) with adversarial verification; an attempt that failed and was retired.\nShow this one concrete image from the text: one sheet of paper cut into four strips, each strip lying in its own small tray in a row, with a dust cloth drawn halfway over the last two trays\nWhy this image (the sentence or idea it illustrates): it turns one goal into a breakdown across classify, work, verify and synthesize, and it was retired\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

`orchestration` is a Claude Code plugin (an add-on that gives Claude Code new skills) that turns one goal into a multi-agent job behind gates: classify, work, verify, synthesize. I no longer use it. I retired it and removed it from every profile, and plain Opus with one skill, `/drive`, replaced it. This page describes the plugin as it stands in its repository and why it was retired.

The repository, `yodem/orchestration`, is private. The commands below show what the plugin did and are not something you can run; what you can reuse is the gate design and the mutation check, both shown below.

This page describes the tool as it is now. It is kept up to date rather than told as a history.

## What is in it

Two skills carry the design. `pipeline` decomposes one goal into verified multi-agent work, and `/work` is the ten-stage lifecycle for work past a one-file fix. A lighter layer, `/task`, runs one model in its own worktree. Eight specialist agent definitions, derived from OrchestKit (an MIT-licensed project), are pinned to a model each.

## How a pipeline run works

**A cost gate decides first whether to fan out at all.** The skill asks one question before any machinery:

```prompt
Before touching any of the machinery below, ask: does this goal fit in a
single context window, with no real risk of agentic laziness (stopping
short), self-preferential bias (a worker grading itself), or goal drift?
```

If the answer is yes, the lead, the main session that splits the work and hands it to agents, is told this:

```prompt
If yes: **say so explicitly and do the work inline, right now, without
orchestration.** Something like: "This fits one context window with no
delegation risk — doing it directly, no pipeline needed." Then do the task
— and once it's done, skip straight to the **Ledger** section at the bottom
and write the `gated: true` line before finishing. Do not read the sections
below the gate; do not skip the Ledger write.
```

The ledger is a log with one JSON line per run. A run that goes past the gate must record `costGate: { orchestrate: true, reason: ... }`. The workflow script throws before it dispatches any agent if the cost gate is absent or its reason is blank, so the gate is code, not a request.

**The goal becomes a contract.** The lead restates it as two to five boolean acceptance criteria, each testable by inspection, a command or a diff, and says them out loud in chat before it authors anything. A criterion like "looks good" is not allowed, because nothing can fail it. The prompt it works from:

```prompt
Restate the user's goal as **2–5 boolean acceptance criteria** — each one
testable by inspection, a command, or a diff, never a vibe ("looks good",
"seems solid" are not acceptance criteria). Say these out loud in chat
before authoring anything. Example shape:

- [ ] `pytest tests/` exits 0
- [ ] the new endpoint returns 401 for an unauthenticated request
- [ ] no finding above medium severity in the security pass survives
      adversarial verification
```

**Work and verify run as a script.** The decomposition is a script for Claude Code's Workflow tool, which runs a script that starts agents and collects their results. It runs the same stages every time, with a capped work-and-verify loop.

**Three reviewers, two of three to pass.** Correctness, security and spec ("exactly what was asked", with no creep and no shrink) each review the output. A reviewer never sees the worker's reasoning, and defaults to "not confirmed" when unsure. Each reviewer gets this prompt with its lens filled in:

```ts
function verifyLensBasePrompt(
  L: { key: string; ask: string },
  result: { output: string; source_of_truth: string }
): string {
  return `You are the ${L.key} reviewer. ${L.ask}\n` +
    `You are NOT shown the worker's reasoning — only its output and the ` +
    `source of truth. Default to confirmed:false when uncertain.\n\n` +
    `Output: ${result.output}\nSource of truth: ${result.source_of_truth}`
}
```

**Work can go to Codex.** A courier agent can hand the Work stage to Codex, OpenAI's coding agent, while Claude does the verify. A gate refuses any run where Codex would both write and verify.

## How a /work run works

`/work` is a ten-stage lifecycle: intake, explore, plan, label, isolate, build, verify, govern, publish and observe. Its center is `flow.mjs`, a stage machine that refuses to enter a stage whose previous artifact is missing. It uses ALE, another CLI of mine, to label tasks, spawn workers and run their checks. The first line opens a run; the second records a person's approval in their own words, next to a hash of the plan:

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/flow.mjs stage <run-dir> intake [--after <prev-run-dir>]
node ${CLAUDE_PLUGIN_ROOT}/scripts/flow.mjs approve <run-dir> --plan <plan> --note "<the user's words>"
```

`CLAUDE_PLUGIN_ROOT` is the plugin's install folder. Independent tasks run in waves, and every dispatch goes through `scripts/dispatch.mjs`, which runs the dispatch check first and refuses before ALE spawns anything. Gates that began as reminders in prose are code that refuses, because the lead could simply skip a paragraph.

## What is checked and working

I built a fresh clone of the repository in a scratch folder today. Nothing here needed a secret or a network call beyond `npm install`.

**The build and the typecheck pass.** Both finished with no errors:

```bash
npm install && npm run build
npm run typecheck
```

**The behavior test passes: 110 passed, 0 failed.** `scripts/behavior-test.mjs` runs the built script with a mocked runtime, including a case where one reviewer throws.

**The mutation check catches all three planted breaks.** The `--mutation-check` flag breaks the built script on purpose, in memory, and passes only if the tests then fail. It printed "mutation detected" for each of the three planted breaks: the retry cap, the two-of-three majority and the family gate. This is the part I would copy into any project:

```js
// --mutation-check: prove these tests can actually fail. Mutates the BUILT
// script in memory (never on disk) to break the cap and the majority rule,
// and asserts the suite goes red. A suite that stays green under mutation is
// the vacuous-check bug all over again.
async function mutationCheck() {
  const src = readFileSync(BUILT, 'utf8')
  const mutants = [
    ['retry cap forced to 1', (s) => s.replace(/attempts < fixRoundCap/, 'attempts < 1')],
    ['majority lowered to 1-of-3', (s) => s.replace(/confirmedCount >= 2/, 'confirmedCount >= 1')],
    ['family gate removed', (s) => s.replace(/executionProvider === 'codex' && verifyProvider === 'codex'/, 'false')],
  ]
```

The recipe works for any gate. For each guard, write one text replacement that breaks it in memory, and fail if the pattern is not found. Run that guard's case against the broken copy. Exit non-zero unless every mutant was caught.

**The plugin validates, with two warnings.** `claude plugin validate` on the built plugin folder passes. It reports two warnings, neither about behavior.

## What is not working, or not proven

- **It cost more than it returned.** My own pre-registered trial of four real bugs gave the same hidden-test results for the plugin and for plain Opus in one headless session, and plain Opus was faster and cheaper. A second trial pointed the same way. The raw results are in a local evidence folder that is not in the repository and that I did not re-open today, so I give no figures here, and this is the reason I retired it.
- **Nothing could stop a run halfway.** The cost gate decides before anything starts; no gate stops a run once its agents are working.
- **The three-reviewer panel never recorded its value.** The run ledger logged no confirmed items and no disagreements for the runs I looked at, so I cannot say it caught anything.
- **My model-graded evals never ran.** I also pinned a model on every agent and handed each run a full handoff file, but never measured either, so I cannot say they helped.
- **Long unattended runs, remote panes and parallel work across repos were not tested** against plain Opus, so the plugin might still help there.
- **ALE is untested on a fresh install.** The plugin depends on it, and I have not tested it from a clean machine.
- **The behavior test checks the built script with a mocked runtime,** not a live run of agents.
- **Not re-run today:** `bash scripts/verify.sh`, which writes a log under `/tmp` and runs host-dependent tests, and any live `/work` or `pipeline` run, which costs money.
- **The repository carries no retirement note.** Its last change came before I stopped using the plugin, so the verdict on this page comes from me, not from the repository.

## Compare your own tooling the way I did

What transfers from this project is the trial, not the plugin. This section is the method, written from my protocol notes; I did not re-open the trial files today, so treat it as advice and not as a measured result.

You need three setups. A is the tooling under test, B is the plain model in one headless session (`claude -p` with no human at the keyboard), and C is the plain model plus one review from a different model family and one fix pass. Write the protocol before any run, with sections for the question, the arms, the tasks, the repetitions, the run order, the metrics, the blind review, the leak protections, the decision rule and the budget cap. Any change after the first measured run is a dated amendment, never an edit.

Pick four real bugs from your own backlog, all at one base commit, and check that every task's tests fail on it. Each task gets a visible test, which the agent sees, and one or two hidden tests kept in a folder outside the repository. End every hidden test with a canary line, a marker string that shows up in a transcript if an agent reads the test, and scan every run's transcript for it afterwards; exclude any run where a canary turns up. Run each setup in a fresh git worktree at the base commit, with only the visible test copied in.

Score each run in a clean place: apply its patch to a fresh worktree, build, copy in the hidden tests and run them, and treat a patch that does not apply as a failure. Strip the setup names from the diffs and give each to the same fixed reviewer, so the findings are blind.

Write the drop rule as a rule before the first run. Mine said that a plain setup replaces the plugin on a task only if its hidden pass rate is at least the plugin's, it has no more high-severity findings, and its median time or cost is lower; and that it replaces the plugin overall only if it wins on at least three of the four tasks and loses on none. A tie, or missing data, keeps the current tooling. Last, break one of your own gates on purpose and confirm your tests notice, as the mutation check above does.

If your setup only ties the plain model, it is taking more than it gives. Mine did, and I stopped using it.

## Do I use it

No. I retired `/work`, `/task` and ALE together and made plain Opus my default. I removed the plugin from every profile and deleted the local code. The repository is still on GitHub, private. For a goal I now run `/drive`, which keeps a check command per step, the lead re-running every check, one review from a different model family, and two human gates, at plan approval and at the end. It drops the stage machine and the ledger. The rule I took most directly from the plugin's failures:

```prompt
A subagent's report is not evidence. Before marking a task done, re-run that step's checks yourself and
run `git status` and `git diff --stat`, then compare the diff to what the step should have touched.
```

The lesson I would take first is about order. I tuned the plugin for weeks before I compared it against the plain model, and two evenings of runs settled what the tuning had not. The comparison should have come first.

## Install and run

Do not install it; I retired it. For the record, the README builds it from `src/` and installs it through a local marketplace (the path is where I kept the clone):

```bash
npm install && npm run build
claude plugin marketplace add ~/dev/orchestration
claude plugin install orchestration@orchestration
```

Further reading:

- OrchestKit, https://github.com/yonatangross/orchestkit. The MIT-licensed project whose eight specialist agent definitions the plugin reused.
- ALE, https://github.com/yodem/agentic-label-engineering. My CLI for task labels, worker spawning and acceptance checks. Retired with the plugin; read it as history, I have not tested a fresh install.
