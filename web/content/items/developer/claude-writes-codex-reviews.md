---
mode: developer
type: post
title: "Claude writes, Codex reviews"
summary: "A review from a different model family caught bugs my passing tests missed, cost 20 extra minutes on four real bugs where it changed nothing, and once let three HIGH defects ship because I read repeated findings as a pass. This is how the review is wired, what the trials showed, and how to set one up."
category: ai-workflow
tags: [code-review, claude, codex, workflow, software-factory]
lang: en
status: published
aiAssisted: true
publishedAt: "2026-10-22"
comments: false
sample: false
image: {"src": "/media/claude-writes-codex-reviews/cover.webp", "alt": "Two different pens lying on a written page: a dark pen that wrote the lines and a teal pen whose small marks sit in the margins", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): Claude כותב, Codex בודק\nCentral idea: Two coding agents: one is the default executor that writes, the other is the reviewer from another model family that reviews what the first wrote.\nShow this one concrete image from the text: two different pens lying across one handwritten page: a dark pen that wrote the lines and a teal pen whose small marks sit in the margin beside a few of them\nWhy this image (the sentence or idea it illustrates): one model family writes and a different one reviews, because a model does not check its own work\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
source: { kind: manual, ref: "Trove WoW cmxso6aem2d6f0lmz36xdq8w7 p8, p468; archived WoW cmv2pma4n0kqi0jl9opqfqys7 p31", note: "WoW p8 (Code Review Approach, updated 2026-10-04: another agent reviews first, e2e tests, Playwright on UI, a personal look, small PRs, diagrams per PR, change graph); WoW p31 entries 2026-10-14 (a fresh-Opus reviewer instead of Codex: 10 min, $4.72, no gain; one review round on convenience components; the arm-trial times and costs), 2026-10-18 ('no new findings' is not a review), 2026-10-20 (/drive ends with one scoped /code-review-x), 2026-10-21 (monitor review: 12 HIGH over 4 rounds in a ~300-line state machine, 2 left open at the cap; redactor review: criticals 2, 5, 2, 3, 0 and the switch to an allowlist plus an external scanner); WoW p468 (reviewers must differ in lens, not just prompt; single-sourced and unverified). Claims ledger: plans/r10-claims/claude-writes-codex-reviews.md. WoW p31 is the journal page as it stood in October 2026. Looked up by hand on 2026-12-30: these entries are on no page of the live book, and p31 of the archived copy now holds December entries, so the old id stays for p31." }
---

The importer shipped with three HIGH defects, and the review had run.

It was the Wispr importer. My review tool, `/code-review-x`, came back with findings: the same two stale findings it had reported on every run, even when I narrowed it to the importer's paths. Nothing in them concerned the importer.

I read "no new findings for my files" as a pass. A side agent flagged it. I then ran Codex directly on the importer's files alone, and it found all three defects.

That day changed how I run reviews. This post is about the whole setup: Claude writes most of my code, Codex reads it, and one small script in between picks the reviewer, gives it guidance, and hands it the full change.

## The reading problem

The setup started with a plain problem. A large pull request written with AI help cannot be read in depth, file by file. My notes on code review name the goal as "maximizing signal-to-time ratio".

The first step in those notes is this: "Let another agent/plugin review the code - delegate the first-pass read to a different AI tool or agent". Everything else I do comes after that first read.

The rest of the list came from practice. Good tests, mainly end-to-end. Playwright on every UI change, edge cases included. Small pull requests. And, at the end, a look of my own.

For that last look I ask each pull request for diagrams of its logic and one example that runs through the new code. A change graph, zoomed to folder, file and function signature, tells me where to read deeply and where a glance is enough.

Why a reviewer from a different model family? I never recorded one moment that decided it. It was an assumption: the model that wrote a change is a poor judge of it, and so is its sibling. The trials further down tested it, and did not settle it.

I also read one outside idea in a practitioner thread: always run two reviewers that differ in lens, not just in prompt, for example one on security regressions and one on spec compliance. It was a single, unverified source. I did not adopt two reviewers. My own size and risk rules later added a second lens inside the same run, which is the nearest I came.

## Who reviews whom

I turned the first-pass read into a skill, `code-review-x`. Its `run.sh` reviews the current worktree with the opposite harness, the agent CLI that runs the model (Claude Code or Codex). If Codex wrote the change, Claude reviews it. If Claude wrote it, Codex reviews it.

The writer is chosen in a fixed order: the `--writer` flag, then the `CODEX_THREAD_ID` variable that a Codex session sets, and otherwise Claude. This is the branch in `run.sh` that picks the reviewer:

```bash
if [[ "$WRITER" == codex ]]; then
  REVIEWER_FAMILY=claude
  REVIEWER_MODEL="claude-opus-5-5"
  REVIEWER_ARGV=(claude -p --model "$REVIEWER_MODEL")
  if ((JSON_MODE)); then
    REVIEWER_ARGV+=(--output-format json --json-schema "$(cat "$SCRIPT_DIR/review-schema.json")")
  fi
else
  REVIEWER_FAMILY=codex
  REVIEWER_MODEL="gpt-6.1-sol"
  REVIEWER_ARGV=(codex exec -m "$REVIEWER_MODEL" --sandbox read-only)
  if ((JSON_MODE)); then
    # -o target is the per-run temp dir; rebuilt with the real path once it exists.
    REVIEWER_ARGV+=(--output-schema "$SCRIPT_DIR/review-schema.json" -o '<ground-dir>/last.json')
  fi
fi
```

Claude is the default writer, so Codex, with `gpt-6.1-sol`, is the reviewer I run most. In the other direction the script runs `claude-opus-5-5`. If you copy this, use any model of the other family that your account can run.

## How the script grew

I did not design `run.sh` in one go. The first version was a skill folder, `SKILL.md` and `run.sh`, so any session can call the review by name. It picked the writer as above, built the diff, and fetched guidance from Trove, the library app I keep my notes and rule books in (next section).

The diff runs from a base: with `--base <ref>`, from the merge base to the working tree, so work already committed on the branch counts along with work not yet committed. Without it, the working tree against `HEAD`, or `HEAD~1` when the tree is clean.

The rest came from gaps I hit:

- **A schema.** Findings came back as free text, with nothing a script could sort by severity, so I added a `--json` mode.

- **New files.** `git diff` does not show untracked files, so a change made mostly of new files looked nearly empty. The script now appends them as new-file diffs, with size caps, and lists the oversized ones by name.

- **The briefing flag.** The script read the briefing, my note on what the change is for, from a fixed file, so a review could pick up the note written for an earlier one. Now it is passed with `--briefing <file>`, with no default path, "so a later review never inherits an earlier briefing".

The importer from the opening came after the briefing flag, and it added a rule rather than code. For a review of one scope, call Codex directly. And if findings repeat word for word, the scope was not reviewed: run it again with a fresh briefing.

## Guidance for a reviewer with no network

The Codex reviewer runs with `--sandbox read-only` and no network, and the prompt tells either reviewer not to call `trove`. So a reviewer cannot fetch its own guidance from my Trove library.

The script fetches it on the host first, from one docs book of coding rules in my library: the table of contents, pages 2, 3 and 19, and up to 5 chapters picked by a keyword map over the changed paths and the added lines. For example, `except|raise` adds one chapter and `async|await` another.

The text goes straight into the prompt. If the fetch fails, the script stops with an error instead of running a review with no grounding:

```bash
  command -v trove >/dev/null 2>&1 || {
    printf 'code-review-x: trove CLI not found; cannot ground the review\n' >&2; return 1; }
  pages="$(select_pages)"
  toc="$(trove items toc "$TROVE_BOOK" --no-session 2>&1)" && [[ -n "$toc" ]] || {
    printf 'code-review-x: grounding prefetch failed (trove items toc): %s\n' "$toc" >&2; return 1; }
  body="$(trove items read "$TROVE_BOOK" --pages "$pages" --no-session 2>&1)" && [[ -n "$body" ]] || {
    printf 'code-review-x: grounding prefetch failed (trove items read --pages %s): %s\n' "$pages" "$body" >&2; return 1; }
```

`TROVE_BOOK` is the id of that private book, and `select_pages` is the keyword map. You do not have the book. You can skip this step, or paste in your own style and review rules in its place. The script itself exits non-zero when the prefetch fails, so an ungrounded review cannot run.

## What the reviewer is told

This is the opening of the prompt every review has run with, exactly as it sits in `run.sh`. The `${...}` parts are filled in by the script: the reviewer family, the writer, the book, the fetched pages and the changed paths.

```prompt
You are the ${REVIEWER_FAMILY} cross-harness reviewer for a ${WRITER}-authored diff.
Your sandbox has no network: do NOT run trove. The grounding material (book
${TROVE_BOOK} table of contents and pages ${PREFETCH_PAGES}) was fetched on the
host and is embedded below. Cite rules from it. The changed paths are:
${CHANGED:-<no tracked paths>}

Inspect the actual files and callers in the worktree, and check data flow,
failure handling, and compatibility.
```

After it come the output rules, my briefing, the grounding and the full diff text. The reviewer gets the diff in the prompt and also reads the files in the worktree. With `--json`, the output rules are these:

```prompt
Goal: review this diff for defects. Context: the changed paths, the diff and the grounding below.
Constraints: report every finding you see, including uncertain and low-severity ones; give each a
severity (CRITICAL: breaks correctness, security or data; HIGH: wrong behavior or a failing test
likely; MEDIUM: a real problem with limited impact; LOW: minor), a confidence 0-1, and in_scope
(false when the problem is not introduced by this diff). Cite rules from the grounding. Do not
filter or soften findings; the caller filters.
Done when: you return one JSON object matching the provided schema, verdict NEEDS_CHANGES if any
in-scope CRITICAL or HIGH finding exists, else PASS.
```

The reviewer reports everything; the caller decides what to fix. Both harnesses validate the answer against the same schema, `review-schema.json`:

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": ["verdict", "findings"],
  "properties": {
    "verdict": {"type": "string", "enum": ["PASS", "NEEDS_CHANGES"]},
    "findings": {"type": "array", "items": {
      "type": "object", "additionalProperties": false,
      "required": ["severity", "in_scope", "confidence", "file", "line", "rule", "fix"],
      "properties": {
        "severity": {"type": "string", "enum": ["CRITICAL", "HIGH", "MEDIUM", "LOW"]},
        "in_scope": {"type": "boolean"},
        "confidence": {"type": "number", "minimum": 0, "maximum": 1},
        "file": {"type": "string"}, "line": {"type": "integer"},
        "rule": {"type": "string"}, "fix": {"type": "string"}
      }}}
  }
}
```

## What the trials showed

I tested review the way I test everything else: on real tasks, scored by hidden tests the agents never saw. The first trial used four real bugs from my orchestration work. All three setups passed every hidden test.

Plain Opus alone took 7 minutes and $2.46. The dollar figures are notional: computed from token counts on subscription plans, not from invoices. Opus plus one Codex review took 27 minutes and $6.30. `/work`, my old multi-agent process with stages and lanes, took 149 minutes and $14.88.

So on those four bugs the review added 20 minutes and $3.84, and it did not change the result. The code passed the hidden tests with or without it.

A second trial, on different tasks, asked the follow-up: does a reviewer from the same family do as well? A fresh Opus reviewer in place of Codex took 10 minutes and $4.72, against plain Opus in that trial at 7.5 minutes and $3.20. My note says "with no gain".

Put side by side, both reviewers added cost and left the hidden-test result unchanged. The trials did not show that a different family beats the same family. Every cell is one run, enough to drop a setup that costs more and returns nothing, not enough to rank close ones.

I keep Codex because of the catches in the next section. Those were not controlled: I have no count of defects found with review against without it on the same work.

## What it caught, and where rounds ran away

The numbers in this section come from my work journal in Trove, as the reviewer reported them at the time. I did not keep the review transcripts, so read them as recorded counts, not audited ones.

The clearest win came in my academic-writer plugin, while I built its document index. From my journal: "It caught real bugs that a passing test suite missed: the order of Ibid. footnote resolution, partial matches counted as resolved, API-key leaks through nested child processes, and test checkers that could pass falsely."

Several rounds of NEEDS_CHANGES were normal there. What made the rounds cheap was resuming the same subagent to fix its own review findings, because it still had the context.

On a monitor I wrote for a fleet of agents, about 300 lines of state machine, Codex found 12 HIGH findings over 4 rounds. Two were still open when I hit the fix cap, my limit on fix rounds: a fallback file lost on a crash, and a ping to the lead session, the main session that hands work to agents, that was never retried.

Since then, code that records what other processes did gets a cross-harness review before I trust it.

Now the other side. On a secret redactor in my personal capture build, the CRITICAL count across rounds went 2, 5, 2, 3, then 0. Each patch to the regular expressions opened the next hole. The zero came only after I changed the approach.

The new approach: an allowlist of what may be recorded (job names, schedules, script paths, variable names, never command text), dropping code and shell lines before summarising, and an off-the-shelf scanner, gitleaks, as a final gate that fails closed.

Two pull requests to academic-writer took 7 and 10 review rounds before merge. Both added safety checks that read the text of an article and decide which footnote and citation marks it may contain, and where. Nearly every round found a new concrete way around the check, and every finding became a regression test.

What finally held was a model of where marks may go, rather than another patch, with any mark the check could not place rejected outright.

A reviewer only pushes one way, toward catching more, so each round I also measured how often the check rejected good text from real articles.

Measuring that rate is how I found one "conservative" fix that quietly turned off corrections for the rest of a real article. I fixed it by capping that effect at one paragraph.

The worst case was a convenience gate: a check that saves me steps rather than guarding anything. Getting around it only means doing by hand the step it would have saved. Still, each review round found another shell-syntax bypass to close, and the build overran by about 7 hours. A full review had gone to a part that did not need it.

Since then I allow one review round on convenience parts, write down their limits, and report elapsed time past about 2 hours.

## Where it sits now

I still use it on every non-trivial change. My standing rule reads: "Every non-trivial diff gets one cross-harness review with /code-review-x before it is called done."

When I retired `/work`, the review was the one part I kept. It is now the last step of `/drive`, the skill I run for any goal, from planning to build to verify: one review over the final whole diff, from the commit recorded when I approved the plan.

The briefing names what was built, the files to review and the base, and says to ignore earlier findings. Only CRITICAL and HIGH findings get fixed, in at most 2 fix rounds, with one re-review per round. The rest go to the final message as follow-ups.

If CRITICAL or HIGH findings remain after round 2, the work closes as "review: findings open". If the tool fails, the result is "review: invalid", never a pass.

A second lens, such as security or data, is added only when the diff is over about 500 lines or 15 files, or touches auth, secrets, migrations or deletion. It is the same run with a briefing that names the lens, not a second reviewer.

## Using it yourself

The skill is a folder under `~/.claude/skills`. There is no install command and no published README. The excerpts on this page are the parts that matter, and the prompt at the end is the portable version.

To rebuild it you need the `claude` and `codex` command-line tools, and `jq` for Claude's JSON output. I assume a working login for each; their own docs cover install and sign-in. In a Claude Code session I start it by name:

```prompt
/code-review-x
```

`/drive` calls it with a base, a briefing and the JSON mode. Here `<sha recorded at plan approval>` is the commit the work started from, and the briefing is a new file for each review:

```prompt
/code-review-x --base <sha recorded at plan approval> --briefing <a file in the session scratchpad> --json
```

When the diff is over the size cap, `/drive` adds a pathspec. `<paths>` comes from `git diff --name-only` against that commit, plus untracked files:

```prompt
/code-review-x --base <sha recorded at plan approval> --briefing <a file in the session scratchpad> --json -- <paths>
```

These are all the options `run.sh` takes, from its usage line:

```text
Usage: %s [--writer codex|claude] [--base <ref>] [--briefing <file>] [--dry-run] [--json] [--prefetch-only] [-- <pathspec>...]
```

Two flags help when testing it: `--dry-run` shows which reviewer it would call, and `--prefetch-only` runs only the grounding fetch. The script refuses diffs over 900000 characters and lists large untracked files by name.

If you build your own, these are the two steps that matter most. First the diff, from `run.sh`:

```bash
if [[ -n "$BASE" ]]; then
  MB="$(git merge-base "$BASE" HEAD 2>/dev/null)" || {
    printf 'code-review-x: cannot resolve --base %s\n' "$BASE" >&2; exit 1; }
  DIFF_REF="$MB"
else
  DIFF_REF=HEAD
  if [[ -z "$(git status --porcelain --untracked-files=no)" ]]; then
    git rev-parse --verify -q HEAD~1 >/dev/null || {
      printf 'code-review-x: clean tree and no HEAD~1; pass --base <ref>\n' >&2; exit 1; }
    DIFF_REF=HEAD~1
  fi
fi
DIFF="$(git diff --no-ext-diff --binary "$DIFF_REF" -- ${PATHSPEC[@]+"${PATHSPEC[@]}"})"
```

Then the call. The whole prompt, with the diff inside it, goes in through stdin, because it can exceed the limit on command arguments. Codex takes `-` to read stdin; `claude -p` reads it without one. `REVIEWER_ARGV` is the reviewer line from the first block, so Claude-written work goes to `codex exec -m gpt-6.1-sol --sandbox read-only` and, per `run.sh`, Codex-written work to `claude -p --model claude-opus-5-5`:

```bash
if [[ "$REVIEWER_FAMILY" == codex ]]; then
  REPORT="$(printf '%s\n' "$PROMPT" | "${REVIEWER_ARGV[@]}" -)"
else
  REPORT="$(printf '%s\n' "$PROMPT" | "${REVIEWER_ARGV[@]}")"
fi
```

`$PROMPT` is one block of text in this order: the opening above, the output rules, the briefing, the grounding, then the diff.

For the one-scope review in the opening, I skipped the script and ran a direct `codex exec --sandbox read-only` review scoped to the files, with the prompt on stdin and `-` as the last argument. Its prompt said to "ignore history, review ONLY these files", then listed them. I kept only that phrase.

You do not need my skill to start. For a direct call, put the output of `git diff <base-ref>` after the prompt below, as `run.sh` does, and send the whole text on stdin to `codex exec --sandbox read-only -` or to `claude -p`.

I wrote that prompt for this page, from my review prompt and the `/drive` rules; I have not run it as written. Give it to a model from the other family. Replace `<your-branch>` with your branch and `<base-ref>` with the commit it started from.

```prompt
Review the diff of <your-branch> against <base-ref>. You did not write this code, and a model from another family did. Inspect the changed files and their callers in the worktree, and check data flow, failure handling, and compatibility. Ignore any findings from earlier reviews. Report every finding you see, including uncertain and low-severity ones, each with file, line, severity (CRITICAL, HIGH, MEDIUM or LOW), a confidence 0-1, in_scope (false when this diff did not introduce it) and a fix. End with NEEDS_CHANGES if any in-scope CRITICAL or HIGH finding exists, else PASS.
```

## Back to the importer

The review that missed the importer's defects did run. It handed back the same two old findings, and I read past them.

If you set this up, first pick which model family reviews which writer. Then set a limit on fix rounds before anything left becomes a known limit. And when findings come back word for word, treat that as no review at all, and run it again on the files you changed.
