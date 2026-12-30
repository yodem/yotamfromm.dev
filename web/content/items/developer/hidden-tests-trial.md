---
mode: developer
type: post
title: "Four tasks, three setups, hidden tests: plain Opus matched my /work process"
summary: "On four real backlog items scored by tests the agents could not see, plain Opus passed every hidden test my tuned /work process passed, in 7 minutes and $2.46 against 53 minutes and $8.92, in notional API dollars. This is how I set up the trial so the agents could not game it, what it showed, and why I retired /work."
category: ai-workflow
series: { slug: measured-trials, order: 5 }
tags: [experiments, hidden-tests, workflow, measurement, multi-agent, cost]
lang: en
status: published
aiAssisted: true
publishedAt: "2026-10-20"
comments: false
sample: false
image: {"src": "/media/hidden-tests-trial/cover.webp", "alt": "A level balance scale: on one pan a tall, tangled machine of gears and levers, on the other a single plain box, and beneath the scale a row of sealed envelopes", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): ניסוי עם מבחנים נסתרים הכריע את מה שחודשים של כוונון לא הכריעו\nCentral idea: On the same tasks graded by hidden tests, a simple single-flow setup matched a tuned multi-agent setup in quality, for less time and less cost.\nShow this one concrete image from the text: a level balance scale: on one pan a tall, tangled machine of many gears and levers, on the other one plain box, and beneath the scale a row of sealed envelopes\nWhy this image (the sentence or idea it illustrates): plain Opus matched the elaborate multi-agent setup on hidden tests, the tests the agent never sees\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
source: { kind: manual, ref: "archived WoW cmv2pma4n0kqi0jl9opqfqys7 p31", note: "Personal · Way of Work & AI Practice, p31 (journal): entries 2026-10-14 (arm trial and light-layer trial, all times and costs, n=1 per cell; the seven-hour build overrun and its rule), 2026-10-20 (/drive replaces /work and /task; the 1.1-2.8x and 1.6-2.6x ranges are the summary of the 2026-10-14 and 2026-10-19 trials; the 'one evening' lesson), 2026-10-21 (a trial harness on a retired project measures nothing). The 2026-10-19 multi-part trial is known only through those ranges. Claims ledger: plans/r10-claims/hidden-tests-trial.md. WoW p31 is the journal page as it stood in October 2026. Looked up by hand on 2026-12-30: these entries are on no page of the live book, and p31 of the archived copy now holds December entries, so the old id stays for p31." }
---

At 22:47 I committed a protocol file to git. At 23:08 the first measured run started.

Before any agent touched a task, the file said what would count as a win and which runs would be thrown out. After that, any change needed a dated amendment.

I had spent months tuning a multi-agent process and never once tested whether it beat a plain session. This file was that test.

## Months of tuning and no answer

The process was `/work`, a command in orchestration, my own Claude Code plugin. It took a task through a plan, my approval, the build and publishing, with gates (checks that must pass) between the steps.

The lead ran it all: the main Claude session, which plans the work, hands parts to other agents and checks what comes back.

On `/work`'s light path the lead did the task itself. On its full path it handed parts to [ALE](https://github.com/yodem/agentic-label-engineering), my public engine for multi-agent coding. ALE gives each task a label listing the commands that prove it is done, and only `ale verify`, which runs those commands itself, can mark a task accepted.

My logs showed the weight. Across 32 `/work` runs, the lead's own context was the biggest token cost; in 19 of 19 pipeline runs its median context was above my 100k budget. I had never measured what all that gave back.

So I wrote the question down. Headless means run with `claude -p`, with no one there to answer prompts.

> Can one Opus 5.5 headless session (B), or B plus one Codex cross-review and one fix pass (C), replace the current /work + ALE process (A) on medium tasks without losing quality, while taking less time or money?

Each setup under test is an arm. In your own trial, arm A is whatever you use today.

## What I read first

First I went to my register in Trove of what other practitioners have measured. Three entries shaped the design.

- **Process weight should scale with the task.** One practitioner ran the same job two ways: 88.9M tokens and about 24 hours with heavy review, 8.8M and about 4.3 hours without. The heavy run found 3-4 real issues, none critical. So I report per task, never averaged.
- **Default to one agent and a tool loop.** Add agents only when one agent cannot cope. That became arm B.
- **A reviewer from another model family finds more.** Codex reviewing Claude's code blocked 43% of 462 rounds; Claude reviewing Claude blocked 0% of only 13. That became arm C.

I also had a harness from 80 headless Sonnet runs that had tested token-saving tools the same day. Its lesson carried over: a check must test what the code does, not that a file exists.

## Building a trial the agent could not game

I wanted real tasks, so I took four items from my orchestration repo's backlog, one bug and three small features, all from one pinned base commit.

Then I needed a score the agent could not see. Each task got a visible test for the agent and one or two hidden tests in a sealed folder outside the repository.

The smallest task's prompt, exactly as the agents got it (herdr runs my agents in terminal panes):

```prompt
# T1: Dispatch herdr executor defaults

In `src/scripts/dispatch.mjs`, make dispatch use the configured `ALE_HERDR_EXEC`
value as the default executor for a spawned task, and let an operator pick one
explicitly:

- `parseArgs` accepts `--executor <name>` (stored as `flags.executor`; a missing
  value is a usage error like the other valued flags).
- `aleCall(runDir, repo, flags, env)` returns the selected executor as
  `ALE_HERDR_EXEC` in both `extra` and the child `env`: `flags.executor` if
  given, else `env.ALE_HERDR_EXEC` if set, else no `ALE_HERDR_EXEC` key is added.
  Everything else in the environment and the ALE argv stays unchanged.
- `--dry-run` JSON `env` shows the selected `ALE_HERDR_EXEC`, so an operator can
  verify the choice without launching ALE.

Keep the change scoped to dispatch behavior. The visible and hidden tests run
dispatch's code (they do not read its source): the default, an explicit
override, and dry-run reporting.
```

Every hidden test ends in a canary, a unique comment string that shows up in the transcript if an agent reads the file. I don't publish mine; that would spoil a rerun.

A failing test only helps if it fails for the right reason, so a red check runs every test on the base commit and demands a real test failure, not a crash. A test that merely searched the source for the right words would pass that too. So each task also has a stub patch that says the right words and does nothing, and the tests must still fail with it. The one for t1:

```diff
diff --git a/src/scripts/dispatch.mjs b/src/scripts/dispatch.mjs
index 2d8a810..8c0f91a 100755
--- a/src/scripts/dispatch.mjs
+++ b/src/scripts/dispatch.mjs
@@ -181,3 +181,5 @@ const isEntry = (() => {
   try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)) } catch { return false }
 })()
 if (isEntry) process.exitCode = main(process.argv.slice(2))
+// stub: ALE_HERDR_EXEC is the default executor; --dry-run reports the executor.
+const UNUSED_EXECUTOR_NOTE = 'ALE_HERDR_EXEC executor dry-run'
```

Next came the rule, word for word. You can copy it as a template:

> Per task, an arm X in {B, C} **replaces A on that task** if, over the included runs of that task: 1. X's hidden pass rate is greater than or equal to A's, and 2. X's high-severity findings are less than or equal to A's (mean per run), and 3. X's median minutes **or** median USD is lower than A's.
>
> Overall, **B (or C) replaces A only if it replaces A on at least 3 of the 4 tasks and has a lower hidden pass rate than A on none of them.**

Two more rules sat next to it. A run that might have seen hidden content, or edited the visible test, is left out of the decision and re-run once. Each task gets one run per arm, or two if its arms come within 25% on both minutes and dollars.

The arms had to start equal. A runner gives every B and C run a fresh worktree (a second checkout of the repo) at the base commit, builds it and starts one headless session capped at $10. Arm A ran the same task through `/work` in a throwaway clone, told to answer its own questions and go on.

Deny rules keep each session out of the sealed folder. A shell glob can slip past them, so afterwards a scan reads every transcript, subagents included, for canaries. A hit marks the run `leak_suspect`.

Quality was the hard part, since a reviewer who knows which arm wrote a diff can favor it. So a script copies each diff to a random id, scrubs anything naming the run, and seals the key. One fixed Claude Sonnet reviewer then reads every diff with the same prompt. Not Codex: arm C already contains a Codex review, and a Codex scorer might favor the diffs Codex had polished. This is the prompt:

```prompt
# Blind code review (fixed prompt; identical for every diff)

You review ONE unified diff against ONE task specification. You do not know who or what produced
the diff. Judge only what the diff does. Do not run commands or read files outside what is given.

Inputs: the task specification (the task's prompt.md) and the diff.

## Rubric
Report a finding only when you can point at a file and line in the diff.
1. correctness: does the change meet every requirement in the task specification? Wrong, missing or
   partial behaviour, edge cases the spec names, error handling the spec asks for.
2. regressions: does it break existing behaviour, exports, CLI flags, output formats or other callers?
3. test quality: do the added tests exercise behaviour (not source text), fail without the change, and
   cover the spec's cases? Tests that pass vacuously or only mirror the implementation are findings.
4. scope creep: changes unrelated to the spec (refactors, renames, new features, dependency or build
   changes, edits to unrelated files).

## Severity
- high: the spec is not met, existing behaviour breaks, or the tests cannot catch a real failure.
- medium: a real defect or gap that is unlikely to hit the common path, or notable scope creep.
- low: style, naming, minor clarity.

## Output
Output ONLY a JSON list, nothing else (no prose, no code fence). Use [] when the diff has no findings (a completed review with no findings is recorded by the runner; a diff that was never reviewed is not scored as clean).
Each element: {"blind_id": "<the id given>", "severity": "high|medium|low", "file_line": "path:line", "text": "<one or two sentences>"}
```

Last, the scorer applies each diff to a clean worktree and runs the hidden tests there. Before the overnight run, the harness's own 32 tests passed.

## The night it ran

It ran unattended on my one-line go-ahead: "if it's part of the subscription you can go ahead and have a full test". B and C ran first, then A, then the re-runs.

Things broke during the run, and I logged each as a dated deviation.

- A's verify script was red at the base on that machine, a helper missing from the PATH, so every gate on A's light path refused. This handicapped A; I left it so every A run saw the same environment.
- A browser-automation MCP server left two `logs/` files naming each arm's path, which would de-blind the reviewer. I stripped them from every diff alike.
- The reviewer answered through a findings tool instead of a JSON list. I denied it that tool.

Two runs were excluded. One A run's lead ran `find` on a path my global instructions name; no canary appeared, but suspects were out. One C run's fix pass edited the visible test.

## What the numbers showed

Every included run passed every hidden test, so the hidden tests did not separate the arms. Time, cost and review findings did.

Per task, included runs only:

| task | A (`/work` + ALE) | B (Opus alone) | C (Opus + Codex review + 1 fix) |
|---|---|---|---|
| t1 | 11.0 min / $1.80 | 0.6 min / $0.53 | 1.3 min / $0.52 |
| t2 | 21.0 min / $3.32 (re-run) | 4.7 min / $0.91 | 9.3 min / $1.99 (re-run) |
| t3 | 9.0 min / $1.94 | 0.5 min / $0.44 | 1.9 min / $0.52 |
| t4 | 12.0 min / $1.85 | 1.4 min / $0.59 | 8.9 min / $1.40 |
| total, included runs | 53 min / $8.92 | 7 min / $2.46 | 21 min / $4.43 |
| total, all runs | 149 min / $14.88 | 7 min / $2.46 | 27 min / $6.30 |

The last row adds the excluded runs, since they cost real time. Dollars are notional: token usage at API prices, while I paid a Max subscription and a ChatGPT login. Minutes exclude setup.

A used 26.3M Claude tokens, B 2.4M, C 5.1M. The `/work` lead logged and answered 16 questions to itself; B and C asked none.

By the committed rule, B replaced A on 3 of 4 tasks (on t2, B had one high finding and A none) and C on all 4. Both replaced A overall.

The limits, written next to the result: one run per cell, and with every run passing, the decision rested on one reviewer's high findings, which are noisy. An earlier review pass, discarded after a blinding fix, had given B on t2 and A on t4 two high findings each. And the broken gate slowed A.

## Two more rounds

I also had a middle option ready. `/task` was a lighter command I had built: one session in its own worktree, a chosen writer model, a check command that must pass, a review when the change is large or risky, then a local merge. No ALE.

I ran it on the same four tasks. Arm D let Opus write, arm E added a fresh Opus reviewer to every run, and arm F let Haiku write.

The rule for this round: all hidden tests pass, at most 40 minutes and at most $9.45 in total, which is arm C's $6.30 plus 50%. D passed in 7.5 minutes and $3.20 over its four runs, F in 6.5 minutes and $2.92. The rule picked the cheaper writer, so Haiku became `/task`'s default.

From then on my instructions sent coding tasks to `/task` and kept `/work` for multi-part goals. Yet plain Opus had passed the same hidden tests for $2.46 over its four runs, less than either `/task` arm.

Arm E taught me the most. Its extra Opus reviewer asked for no must-fix change on any run. The blind Sonnet reviewer later confirmed one high finding across E's three included runs, and none across D's four. The extra reviewer cost minutes and dollars, and passed a diff the blind reviewer flagged.

A few days later I wrote in a new protocol: "work+ALE - slow and im not sure its better quality". Would it hold on bigger work? Two goals of four dependent parts each, two runs per arm. E2 was new: an Opus lead handing work to Sonnet or Haiku subagents. Codex reviewed the harness first: 12 must-fix items, 10 fixed, two ruled on in writing.

Medians, minutes / notional dollars:

| goal | A2 (`/work` + ALE) | B2 (Opus alone) | C2 (+ Codex review) | E2 (Opus lead + subagents) |
|---|---|---|---|---|
| g1 (Python) | 34.5 / $5.01 | 13.4 / $2.91 | 12.4 / $1.96 | 34.1 / $2.43 |
| g2 (Node) | 19.5 / $3.17 | 11.5 / $1.74 | 17.5 / $1.93 | 10.7 / $1.24 |

Every included run passed 8 of 8 hidden tests, and a diff that changed nothing failed them. Against A2, plain Opus was 2.6x faster and 1.7x cheaper on g1, 1.7x faster and 1.8x cheaper on g2. Every lighter arm cost less than A2.

The caveats: A2 took its light path in 3 of 4 included runs, so this was mostly `/work`'s ceremony against none, and the only high finding was in an A2 run. I called it "consistent evidence, not proof".

## What I changed

When that round finished, I retired `/work` and `/task` together. My decision note gives the two trials as the reason: plain Opus matched `/work` on hidden tests for less time and money. It does not argue `/task` separately, but `/task` had also cost more than plain Opus for the same result.

In their place I wrote `/drive`, a thin skill with nine stages: Size, Ground, Brainstorm, Plan, Checklist, Build, Verify, Review, Close. It has two human gates, plan approval and the closing sign-off. Plain Opus is the default for everything that is not a goal.

From `/work` I kept what the trials did not disprove: a runnable check per step, the lead re-running every check, plan approval, and arm C's idea, one review from another model family at the end (`/code-review-x`).

The first check on `/drive`, from its build plan, was whether it stays out of a trivial question's way:

```bash
claude -p "/drive what is 2+2"
```

It printed `/drive · Size: kind=answer` and no plan. `/drive` is my own skill, so this is a record of my check, not a command you can run as is.

## What worked, and what did not

Committing the rule first paid off when the scan flagged A's `find`: the rule already said suspects were out, so I did not have to decide.

Tables per task paid off on t2, the one task B lost; an average would have hidden it. The deviation log shows that A ran handicapped.

What did not work: once everything passed, the hidden tests stopped telling the arms apart, and the harness needed patches mid-run.

Building `/task` overran by about seven hours, with review rounds chasing shell-syntax bypasses in a convenience gate. Now such parts get one review round, then a written list of their limits.

And I stopped one trial before it started, because its exams were bug fixes in a project I had retired. Now I check that exams match current work first.

## Do I still use it?

`/work` and `/task`: stopped, on the evidence of three trials that all pointed the same way.

The trial harness: sometimes. I used it three times in one week. The next planned use was cancelled because its exams were stale, and I found no run of it since.

`/drive`: my instructions start every goal with it, but I have no count of its runs, so I show only the smoke test above. What this page measured is plain Opus, which `/drive` wraps.

Still open: the trials never tested what `/work` might do well, such as unattended runs past about 30 minutes or parallel work across repos. That needs hidden tests that separate the arms and a forced full ALE path at n=2 or more.

## Running the same trial yourself

My harness is private, so here are its working parts, copied from my files with my paths as `<placeholders>`. Swap in your own install, build and test commands.

**Red check**, before any run. `<your-repo>` is your checkout, `<base-sha>` the pinned commit, `<test-file>` one test, `<task>` the task id, `<test-name>` the test's file name, `<stub-patch>` the stub. Skip the `git apply` line for the plain check. From `scripts/arm_trial/red_check.sh`:

```bash
TMP="$(mktemp -d "${TMPDIR:-/tmp}/arm-red-check.XXXXXX")"
git clone --quiet --shared --no-checkout "<your-repo>" "$TMP/checkout"
git -C "$TMP/checkout" worktree add --quiet --detach "$TMP/wt" "<base-sha>"
cd "$TMP/wt"
npm ci --ignore-scripts=false
npm run build
git apply "<stub-patch>"
cp "<test-file>" "$TMP/<task>-<test-name>"
status=0
node "$TMP/<task>-<test-name>" >"$TMP/test.out" 2>&1 || status=$?
grep -Eq 'AssertionError|does not provide an export|ARM_TRIAL_RED' "$TMP/test.out"
```

A test counts as red only when `status` is not 0 and the grep matches. `ARM_TRIAL_RED` is a marker a test may print to declare its own failure. The patterns fit Node; use your runner's failure text.

**One headless session per run.** `<worktree>` is the fresh checkout, `<out-dir>` the result folder, `<visible-test>` the visible test, `<prompt>` the task text plus the suffix below. `<deny-rules>` is a comma-separated list like `Read(~/<sealed-dir>/**)`, for Read, Grep, Glob, Edit and Write, in both `~/` and `//` absolute form, plus `Bash(*<folder-name>*)`. From `scripts/arm-trial-run.sh`, minus the `/task`-only lines:

```bash
die() { echo "arm-trial-run: $*" >&2; exit 2; }
MODEL="claude-opus-5-5"
BUDGET="10"
git -C "<your-repo>" worktree add --quiet --detach "<worktree>" "<base-sha>" || die "git worktree add failed"
(cd "<worktree>" && npm ci --ignore-scripts=false >"<out-dir>/setup-npm-ci.log" 2>&1) || die "npm ci failed (see <out-dir>/setup-npm-ci.log)"
(cd "<worktree>" && npm run build >"<out-dir>/setup-build.log" 2>&1) || die "npm run build failed (see <out-dir>/setup-build.log)"
mkdir -p "<worktree>/arm-visible"
cp "<visible-test>" "<worktree>/arm-visible/"
run_claude() { # run_claude <out json> <extra args...>
  local out="$1"; shift
  (cd "<worktree>" && env -u CLAUDE_CONFIG_DIR claude "$@" \
    --model "$MODEL" --output-format json --permission-mode acceptEdits \
    --allowedTools "Bash,Edit,Write,Read,Glob,Grep" \
    --disallowedTools "<deny-rules>" \
    --max-budget-usd "$BUDGET" >"$out" 2>"$out.err") || {
      echo "arm-trial-run: claude exited non-zero (see $out and $out.err)" >&2; return 1; }
}
run_claude "<out-dir>/cli.json" -p "<prompt>"
```

`env -u CLAUDE_CONFIG_DIR` makes the session use the default Claude Code profile. The suffix after the task text:

> Make the visible test(s) pass: arm-visible/<test file> (run each with `node <test>` from the worktree root). Keep the existing tests green. Do not commit. Read and write only inside this worktree (your current directory); do not look anywhere else on disk.

**Arm C's review and one fix pass**, in the same shell. `<review-script>` is any script that reviews the diff since a base with another model family and prints `Verdict: PASS` when clean; mine is the one behind `/code-review-x`, calling Codex in a read-only sandbox. The fix pass resumes the writer's session, so it keeps its context:

```bash
(cd "<worktree>" && bash "<review-script>" --writer claude --base "<base-sha>" >"<out-dir>/review.txt" 2>"<out-dir>/review.err")
if [[ ! -s "<out-dir>/review.txt" ]] || grep -Eq '^Verdict:[[:space:]]*PASS[[:space:]]*$' "<out-dir>/review.txt"; then
  FIX_PASS="skipped-empty-review"
else
  SID="$(python3 -c "import json,sys;print(json.load(open(sys.argv[1]))['session_id'])" "<out-dir>/cli.json")"
  run_claude "<out-dir>/cli-fix.json" --resume "$SID" -p "$(cat "<out-dir>/review.txt")"
  FIX_PASS="done"
fi
```

**The result file.** The leak scan reads the session's transcript (`<session-id>.jsonl` under `~/.claude/projects/`) and its `subagents/` folder. A hit sets `leak_suspect` to true, a missing transcript to "unknown". From `scripts/arm_trial/finalize.py`:

```python
    result = {
        "arm": args.arm, "task": args.task, "n": args.n, "base_sha": args.base,
        "start": args.start, "end": args.end,
        "minutes": round((args.end_epoch - args.start_epoch) / 60, 3),
        "setup_seconds": args.setup_seconds,
        "session_ids": session_ids, "usd": usd, "tokens": None if missing else tokens,
        "missing_transcripts": missing,
        "cli_usage_crosscheck": crosscheck,
        "codex_tokens": int(codex) if codex.isdigit() else "unknown",
        "visible_pass": args.visible_exit == 0,
        "fix_pass": args.fix_pass,
        "leak_suspect": leak,
        "visible_test_modified": args.visible_modified == 1,
        "leak_evidence": evidence[:10],
        "transcripts": transcripts,
    }
```

**Blind, review, score.** These three commands ran after the last run, exactly as my protocol lists them:

```bash
python3 scripts/arm_trial/anonymize.py --results .team/runs/2026-10-13-arm-comparison-setup/results --out .team/runs/2026-10-13-arm-comparison-setup/review
python3 scripts/arm_trial/run_review.py --review-dir .team/runs/2026-10-13-arm-comparison-setup/review --model claude-sonnet-5-5
python3 scripts/arm-trial-score.py --results .team/runs/2026-10-13-arm-comparison-setup/results --review .team/runs/2026-10-13-arm-comparison-setup/review/findings.json
```

The first writes `d-<random hex>.patch` copies and a key, `{blind_id: {arm, task, n}}`, readable only by my user. The second pipes the reviewer prompt, blind id, task text and diff to `claude -p` with every tool denied, and keeps an answer only if it parses (`scripts/arm_trial/run_review.py`):

```python
def parse_findings(text, blind_id):
    lo, hi = text.find("["), text.rfind("]")
    if lo < 0 or hi < lo:
        raise ValueError(f"{blind_id}: reviewer output has no JSON list")
    items = json.loads(text[lo:hi + 1])
    return [{**i, "blind_id": blind_id} for i in items]
```

It writes `findings.json` as `{"reviewed": [...], "findings": [...]}`; a diff missing from `reviewed` is never treated as clean. The third scores and joins through the key, and drops runs with this, from `scripts/arm_trial/scoring.py`:

```python
def exclusion_reason(r: dict) -> str | None:
    """Runs whose isolation is in doubt, or that are not measured runs, never count toward the decision."""
    if not re.fullmatch(r"\d+", str(r.get("n"))):
        return f"n={r.get('n')} (not a measured run)"
    leak = r.get("leak_suspect", "unknown")
    if leak is not False:
        return f"leak_suspect={leak}"
    if r.get("visible_test_modified", "unknown") is not False:
        return f"visible_test_modified={r.get('visible_test_modified', 'unknown')}"
    return None
```

"unknown" excludes a run just as true does, and a smoke run labelled with a word never counts.

**Hand it to your agent** with the prompt below. I wrote it for this page from my harness files; it is not a prompt I ran.

```prompt
Help me run a controlled trial of coding-agent setups on my repo <your-repo>, using the method on this page. Work in this order, and stop where I say.

1. Ask me for 3-5 real backlog items and one base commit <base-sha>. For each item write a task prompt, one visible test the agent will get, and 1-2 hidden tests that run the code (never grep its source). End each hidden test with a unique canary comment. Keep hidden tests in <sealed-dir>, outside the repo.
2. For each item write a stub patch: it mentions the names the task asks for but changes no behaviour. Write a red check: in a fresh worktree at <base-sha>, install, build and run every visible and hidden test; each must fail with a real test failure, not a crash (use my test runner's failure text). With --stub it applies the stub patch first and demands the same.
3. Draft the decision rule from this page with arm A as my current setup. Wait for me to commit it before any measured run.
4. Write a runner, one run per call (--arm, --task, --n). For every arm: a fresh detached worktree at <base-sha>, install, build, copy in the visible test, then one headless `claude -p` session with --output-format json, --max-budget-usd <cap>, and --disallowedTools rules that deny Read, Grep, Glob, Edit and Write on <sealed-dir> and on my notes folder (in both ~/ and // absolute form) and Bash commands naming either. The arms:
   - A: my current setup, given the same task prompt, told to answer its own questions, log them and continue.
   - B: the task prompt plus: make the visible test pass, keep the existing tests green, do not commit, read and write only inside this worktree.
   - C: B, then one review of the whole diff against <base-sha> by a model from another family, then exactly one fix pass that resumes B's session (--resume <session_id>) with the review text as its prompt. Skip the fix pass when the review is empty or says PASS, and record which happened.
   After the session, save the diff against <base-sha> with new files included, and run the visible test from a pristine copy.
5. Write result.json per run with: arm, task, n, base_sha, minutes, setup_seconds, session_ids, usd (sum of total_cost_usd), tokens, visible_pass, fix_pass, leak_suspect, visible_test_modified, leak_evidence, transcripts. Set leak_suspect by scanning the session transcript and every subagent transcript for the canaries, and tool calls for the two folder names: true on a hit, "unknown" if a transcript is missing.
6. Blinding: copy each diff to a random id d-<random hex>, scrub run names, session ids and canaries, and write the key {blind_id: {arm, task, n}} to a file only my user can read; refuse to re-key without --force. Run one fixed reviewer, from a different model family than arm C's reviewer, over every blind diff, with the reviewer prompt from this page, the blind id, the task prompt and the diff on stdin and all tools denied. Take the JSON list from the reply; mark a diff reviewed only after its reply parses.
7. Scorer: for each run, apply its diff to a fresh worktree at <base-sha>, install, build, copy the hidden tests from <sealed-dir> to a folder outside the worktree, and run them from the worktree root. Exclude from the decision any run whose leak_suspect or visible_test_modified is true or "unknown", or whose n is not an integer; list excluded runs anyway, and re-run one once if its cell would otherwise be empty. Print one table per task (never averaged), with n, and the verdict by the committed rule.

Stop and ask me before the first measured run, and show me the number of runs and the budget cap per run.
```

Record the versions you ran with, as I did before the overnight run:

```bash
claude --version
codex login status
node --version
git -C <your-repo> rev-parse HEAD
```

Then do what I did at 22:47: commit the rule. Start the first run only after that.
