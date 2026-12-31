---
mode: developer
type: post
title: "Caps, gates and routing belong in code"
summary: "Every rule I left to an agent's judgment was skipped sooner or later: a stamp-at-the-end reminder that was broken in every one of its 32 failures, a 650,000-token ceiling a run overspent to 1,444,564, a judge that opened 20 of 48 screenshots. This is how I moved those rules into scripts, hooks and exit codes, how I prove each gate can fail, and how you can write one."
category: ai-workflow
tags: [workflow, guardrails, testing, model-judge, software-factory]
lang: en
status: published
aiAssisted: true
publishedAt: "2026-10-21"
comments: false
sample: false
image: {"src": "/media/deterministic-gates/cover.webp", "alt": "A small mechanical boom barrier blocks a narrow track, its arm locked by a toothed ratchet, and beside it on the ground lies a crumpled blank note", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): שערים דטרמיניסטיים במקום שיפוט של מודל\nCentral idea: When a step can be a script, a hook or an exit code, it is written as code and the model is kept out of the decision; a script, not the model, picks the lane a task runs in.\nShow this one concrete image from the text: a small mechanical boom barrier across a narrow track, its arm locked down by a toothed ratchet and a steel pin, and beside it on the ground a crumpled blank advice note\nWhy this image (the sentence or idea it illustrates): if an agent's judgement can change the outcome, it is not a gate but a recommendation\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
source: { kind: manual, ref: "Trove WoW cmxso6aem2d6f0lmz36xdq8w7 p468, p478, p479, p294; archived WoW cmv2pma4n0kqi0jl9opqfqys7 p31", note: "WoW p468 (the gate test and the three things that belong in the orchestrator; the page marks its evidence as unverified and single-sourced); WoW p478 (the 2026-09-08 mutation run: behavioural suite 97 passed / 3 failed, grep checks still green, and the earlier retry-cap and 2-of-3 mutation); WoW p479 (decision-layer cascade: script, typed judge, LLM; thresholds; adoption steps); WoW p294 (the bakeoff judge applied its cap inconsistently, so the cap moved into code; the VIEWED count; corrected verdict 8.18); WoW p31 entries 2026-10-22 (the 'tool really used' check counted calls, not successful results; Stitch generations finished after the timeout; a mutation proof needs a green baseline), 2026-10-18 (a journal rule is not a gate), 2026-10-21 (judge viewed 20 of 48, today on p294). Claims ledger: plans/r10-claims/deterministic-gates.md. WoW p31 is the journal page as it stood in October 2026. Looked up by hand on 2026-12-30: the entries of 2026-10-18 and 2026-10-22 are on no page of the live book, and p31 of the archived copy now holds December entries, so the old id stays for p31." }
---

The judge was asked to look at 48 screenshots. It opened 20 of them, and wrote that the rest were "assumed consistent".

It was a Sonnet session in a design trial, grading websites that different design tools had built.

I already had a rule for this. It sits in the conventions file that every one of my Claude Code sessions loads:

```prompt
Deterministic over LLM: if a step can be a script, a hook or an exit code, write it as code. Caps,
gates and routing belong in code.
```

A gate is a check that must pass before work moves on, a cap is a limit such as a number of retries, and routing is the choice of which model or path does a step.

## Rules I wrote down and watched fail

The first failure was my own orchestration plugin. Before it was a plugin, its pipeline lived as four prose skills. On every run the lead, the main session that splits the work and hands it to other agents, read them and wrote its own plan.

It drifted. One run stated a ceiling of 650,000 tokens and spent 1,444,564. Another spent 1,319,890 with no ceiling at all and closed 0 of its 4 acceptance criteria.

The gates were paragraphs too. This cost gate, from the retired skill, asked the lead whether the goal needed the pipeline at all:

> Before touching any of the machinery below, ask: does this goal fit in a single context window, with no real risk of agentic laziness (stopping short), self-preferential bias (a worker grading itself), or goal drift?

The lead could simply skip it.

Later, a weekly scorer checked the build stamp, the line a run writes to mark its build stage done. The stamp was meant to come only after every task had been submitted. That check passed 0.22 of the time, and in all 32 failures the stamp came too early. The rule was a reminder in prose: "stamp at the end".

Another rule said to bump the plugin's version whenever its files changed, since Claude Code refreshes an installed plugin only when the version changes. I wrote it down in my journal. It recurred within a day.

My user-level setup had the same problem. Prose rules in `~/.claude/CLAUDE.md` about files an agent must not touch became a hook, `guard-writes.py`, that runs before every edit.

## What I read first

The sharpest version came from a practitioner thread. Its test: could an agent's judgment change the outcome? If it could, what you wrote is a suggestion.

It named three things that belong in the script: caps on retry loops, quality gates between stages, and which model runs which stage.

The person who posted it said his agent had written the report and he had not checked it. So I took the ideas and not the figures, and tested each idea on my own runs.

The second source was a shipped example: Claude Code's auto mode, from the "permission modes" page of its docs. It decides in a fixed order: rules, a cheap auto-approve, a classifier model, then a human. For the state of the repo it runs a command like `git status` instead of asking a model.

From those two I wrote a cascade in my notes. A script whenever the answer can be computed. A typed judge, a model that may only answer from a fixed set such as yes or no, for one fuzzy judgment. A full model only for multi-step reasoning and written text.

## Moving the gates into the script

**The pipeline became a script.** I shipped the four stages as a script that ran the same way every run. The budget check ran only between stages and could not reach inside a running agent. So I deleted the number and kept the cost gate, which decides before anything starts whether to fan out at all.

**The gates moved in too.** They now threw an error before any agent was dispatched, so the lead could no longer skip them. I added a capped loop of work and verify, `fixRoundCap`, and three reviewers where two of three had to agree.

**Then I attacked my own build.** An adversarial review found four defects. A guard sat after an early `return`, so it never fired. The gates checked only that a list was non-empty, so `[""]` passed. The verify checks were greps over source. One erroring reviewer dropped the whole work item.

**I wrote a behaviour test.** `scripts/behavior-test.mjs` runs the built script with a mocked runtime and asserts on what it returns. Its `--mutation-check` flag breaks the script in memory and passes only if the tests catch every break.

This is history from the retired plugin. Each mutant edits the built script's text, and the check counts it caught when the scenario it should break changes its result:

```js
  const mutants = [
    ['retry cap forced to 1', (s) => s.replace(/attempts < fixRoundCap/, 'attempts < 1')],
    ['majority lowered to 1-of-3', (s) => s.replace(/confirmedCount >= 2/, 'confirmedCount >= 1')],
    ['family gate removed', (s) => s.replace(/executionProvider === 'codex' && verifyProvider === 'codex'/, 'false')],
  ]
```

A mutant whose pattern is not found fails too, so a rename cannot quietly turn the check off. That rule is the part worth reusing.

**A gate's test counts what did not happen.** The family gate refused a run where one model family both wrote and verified the work. Its test counted agent calls and asserted zero.

**The stamp became a gate that refuses.** After the 0.22 score, the build stage would not stamp until every task had a submission after its last spawn.

**Dispatch went through one door.** In one run the commands that start workers were chained with no stop on error, so workers were spawned even after two checks had refused. I sent every dispatch through one script that runs the checks first and starts nothing if any task fails. I have no later score for either of these two gates.

**The version rule became a release check.** `scripts/release-check.sh` fails when plugin files changed since the newest version tag but the manifest version did not.

My task engine, ALE (agentic-label-engineering), took the same line from the start. It turned a plan into labelled tasks and handed them to agents. Only `ale verify` could mark a task accepted, after running its 2 to 5 acceptance commands itself. Its watchdog contains no model.

## Proving each check can fail

The greps were the lesson I had to learn twice.

First, mutating the retry cap and the two-of-three rule left the grepped strings intact in comments, and every check passed. Then I replaced the family gate's condition with `if (false)` and rebuilt.

The behaviour suite went red: 97 passed, 3 failed, the call-counting assertion among them. Two grep checks stayed green, matching "GATE family" in a comment the mutation left alone.

The rule I drew: a grep is fine for the presence of a file, a pinned value or an absent forbidden string, never for behaviour.

For an earlier version of this site I wrote the same proof as a shell script, `prove-checks.sh`. It breaks each of 10 features and expects its check to go red. Each case first runs the check unbroken and demands green, because of one false red.

A Playwright `-g` filter had a space where the test title had a colon. It matched no tests, exited non-zero, and counted as "red".

The two helpers are the reusable part; point them at your own checks. Here they are with one of the ten cases. `LOG` and `fails` are set at the top of the script, and `restore` puts the file back from git and rebuilds:

```sh
expect_green() { # name, command: the unmutated check must pass, or a "red" proves nothing
  if sh -c "$2" >/dev/null 2>&1; then :; else echo "INVALID      $1 (fails before mutation)" | tee -a "$LOG"; fails=$((fails + 1)); fi
}
expect_red() { # name, command
  if sh -c "$2" >/dev/null 2>&1; then echo "STILL GREEN  $1" | tee -a "$LOG"; fails=$((fails + 1)); else echo "red (good)   $1" | tee -a "$LOG"; fi
}
expect_green "css: physical margin-left" "node --test tests/static/css.test.mjs"
MUTATED=src/styles/components.css
printf '.x { margin-left: 1rem; }\n' >> src/styles/components.css
expect_red "css: physical margin-left" "node --test tests/static/css.test.mjs"
restore
```

The script also refuses to run over uncommitted changes, because a review marked my first restore, a blanket `git checkout -- src`, as critical.

## Judges that answer closed questions

Another model judge in the same trials was meant to cap a distinctiveness score at 4 for any site that fell into a known look, one of the three generic AI-site styles: cream with serif type and a terracotta accent, black with one neon accent, or newspaper hairlines. It applied its own cap inconsistently.

It capped plain Opus but not Stitch, Google's AI design tool, though both fell into the same look. And it capped Claude Design, whose screenshots fell into none of the known looks.

So the judge lost the cap. It now answers three yes-or-no questions per screenshot, and code applies the cap. From `scripts/apply_cap.py`:

```python
    hit = sorted(v for v, flags in views.items() if any(flags))
    t["distinctiveness_capped"] = min(t["distinctiveness"], 4) if hit else t["distinctiveness"]
    t["judge_cap_disagrees"] = (t["distinctiveness"] <= 4) != bool(hit)
```

The prompt now also asks for a count at the end. This is the whole classifier prompt from my `/design-site` skill:

```prompt
You are a blind design classifier. Read-only task: do not edit, create or run anything.
Directory: {dir}
It holds {n} screenshots with neutral names (some are phone-width, some desktop-width):
{files}
 Look at ALL {n} screenshots with the Read tool, one by one; do not
skip any and do not guess from file names.

For each image answer yes or no to:
- cream_serif_terracotta: warm cream/off-white or warm dark-brown ground AND serif display type AND a
  terracotta/rust/salmon/orange-brown accent (all three must be true).
- black_neon: near-black ground with a single acid/neon accent colour.
- broadsheet_hairlines: newspaper-style hairline rules with dense text columns.

Return ONLY a JSON object {image_name: {"cream_serif_terracotta": bool, "black_neon": bool,
"broadsheet_hairlines": bool}} with exactly one key per listed image and no other keys (the file name, e.g. "07.png"), no other text.
Then on a new line write 'VIEWED: <number of images you opened>'.
```

The judge's own `VIEWED` line is not trusted. Code counts the distinct images the session read from its tool events. Fewer than given means one re-run; still short means the record is invalid.

Across the skill's 3 trial runs, all 12 judge records were valid, with counted views equal to the images given: 60 of 60, 16 of 16 and 52 of 52.

## Three exits, and a test for each

A gate with only pass and fail will one day pass because it could not run. My site's safety gate scans the built pages for private infrastructure before publishing, and it has three exits. This is the whole script, `safety-check.sh`:

```sh
#!/bin/sh
# Public-safety grep over a directory (the built site). Usage: sh scripts/safety-check.sh <dir>
# Exit 0: clean. Exit 1: hits, printed as file:line:text. Exit 2: invalid (bad dir, no files, or grep error).
# Fails closed: any grep error is "invalid", never "clean". Patterns: scripts/safety-patterns.txt.

if [ $# -ne 1 ]; then
  echo "usage: safety-check.sh <dir>" >&2
  exit 2
fi
DIR=$1
PATS="$(cd "$(dirname "$0")" && pwd)/safety-patterns.txt"

if [ ! -d "$DIR" ]; then
  echo "safety-check: invalid: '$DIR' is not a directory" >&2
  exit 2
fi
if [ ! -r "$PATS" ]; then
  echo "safety-check: invalid: pattern file missing: $PATS" >&2
  exit 2
fi
COUNT=$(find "$DIR" -type f | wc -l | tr -d ' ')
if [ "$COUNT" -eq 0 ]; then
  echo "safety-check: invalid: no files under '$DIR'" >&2
  exit 2
fi

NPATS=$(grep -c -v -e '^#' -e '^[[:space:]]*$' "$PATS")
if [ "$NPATS" -lt 1 ]; then
  echo "safety-check: invalid: no patterns in $PATS" >&2
  exit 2
fi

# Every file is scanned except binaries (-I); SVG and other text assets are included.
# grep exits 0 on a hit, 1 on none, 2 on any error (unreadable file, bad pattern).
grep -v -e '^#' -e '^[[:space:]]*$' "$PATS" | grep -r -n -i -I -E -f /dev/stdin "$DIR"
status=$?
case $status in
  0) echo "safety-check: hits found in $DIR ($COUNT files)" >&2; exit 1 ;;
  1) echo "safety-check: clean ($COUNT files)"; exit 0 ;;
  *) echo "safety-check: invalid: grep failed (exit $status)" >&2; exit 2 ;;
esac
```

The patterns file sits next to the script: one extended regex per line, with `#` comments and blank lines skipped. One of its generic lines, for anything shaped like an IP address, is `\b([0-9]{1,3}\.){3}[0-9]{1,3}\b`. I do not show the rest, because those lines name the private infrastructure they hunt for.

A wrapper, `safety-scan.sh`, turns the built HTML into visible text, runs `safety-check.sh` on it, then checks seven secret-format patterns across every file.

The gate has its own test, `test-gates.sh`, which expects an exact exit code for each known input. It lives in my site's repo, so there is nothing to install. Its helper and the safety cases:

```sh
fail=0
expect() { want=$1; shift; "$@" >/dev/null 2>&1; got=$?; [ "$got" = "$want" ] || { echo "FAIL ($got, want $want): $*"; fail=1; }; }
expect 0 sh scripts/safety-scan.sh "$T/ok"; expect 1 sh scripts/safety-scan.sh "$T/ip"; expect 1 sh scripts/safety-scan.sh "$T/key"
expect 2 sh scripts/safety-scan.sh "$T/missing"
rm -rf "$T"
[ $fail = 0 ] && echo "gates ok: 7 cases"; exit $fail
```

The `expect` helper is the part to copy: give it the exit code you want and the command to run. The cut lines build a temporary folder `$T` with a clean page, a page naming a private IP address, and a script bundle holding a fake cloud access key, plus cases for a drift gate. Run whole for this page, it printed `gates ok: 7 cases` and exited 0.

Every plan I run now gets checked the same way. These are the check rules from my `/drive` skill, which I use for every goal:

```prompt
- A check is a command that exits 0 for a pass, or it is tagged `manual` with what Yotam should look at.
- Use POSIX shell, run exactly as written: `grep -E`, not `\|`; a "prints nothing" check expects exit 1;
  a value check uses `test "$(...)" = X`.
- Prefer behaviour over text: running a test beats grepping source. A "something exists" check pairs
  with a count or an absence check. No check depends on a later publish step.
- A test suite check must show more than 0 tests collected.
- Three results, not two: pass, fail, or invalid (the check itself could not run). Invalid is
  reported and never counted as a pass.
```

## What did not work

**A gate with no data.** The plugin's budget fields stayed empty for five weekly reviews in a row, so a breach could never be detected. The three-reviewer panel logged 0 confirmed items across 22 runs in one week. It ran on every item and left no record that it had ever changed a result.

**A gate that counted the wrong thing.** A harness for another design trial checked that each setup really used its tool by counting calls to Stitch. Then I saw Stitch had produced only 1 of 7, 1 of 5 and 0 of 4 screens. So the gate began counting successful results only, with a timed-out call as a failure.

That was wrong the other way: calls timed out on my side while Stitch went on and finished. With one Stitch project per screen, it worked 4 of 4. The gate still counts successful results and needs at least one generated screen. Check what a counter counts against the real outcome before trusting it.

**Patching a text parser one hole at a time.** My cross-harness reviewer, `/code-review-x`, ran 7 and 10 rounds on two pull requests to my academic-writer repo, for safety gates that parse text from a model or an author, such as quoted evidence. Nearly every round found a new bypass, and each patch opened the next hole.

What converged was a model of the input instead of a patch. First a grammar for where quotation marks may sit, then every plausible reading of an ambiguous mark. Last, the gate fails closed: when it is unsure, it refuses. Each finding became a regression test.

A secret redactor went the same way, with critical findings of 2, 5, 2, 3, then 0, until an allowlist and an off-the-shelf scanner became the final, fail-closed gate. Now I cap fix rounds at 2; a third round that still finds new edge cases means the approach is wrong.

**Retired code that keeps running.** The week after I retired ALE, it still made 192 of the 466 calls to one of my services, from an old log or a leftover caller. Retiring a tool means removing its callers.

## Do I still use it

Yes, every day. The rule is still in my conventions file, and `/drive` enforces it through those check rules. These gates still run:

- `guard-writes.py`, before every edit and shell command, guarding my settings and files agents must not touch.
- The site's safety gate and its self-test, before anything is published.
- The `/design-site` judge with code-counted views, whose 87 tests pass.

Retired: the orchestration plugin with all its gates, since plain Opus matched it on [hidden tests](/developer/blog/hidden-tests-trial/), tests the agents could not see, in less time and for less money. ALE, the task engine the plugin dispatched through, was retired with it the same day.

## Writing your own gate

Nothing here is a package to install; these are the steps I follow.

**Ask the test question.** Could the agent's judgment change this? If the answer can be computed, it goes in a script. A fuzzy call gets a closed yes-or-no question, and code does the arithmetic.

**Give it three exits.** 0 pass, 1 fail, 2 invalid. Invalid is never a pass. `safety-check.sh` above is a complete example.

**Prove it can fail.** Run it green first, then break the thing it guards and demand red.

**Wire it where the agent cannot skip it.** A PreToolUse hook gets the tool call as JSON on stdin, and exit 2 with a message on stderr refuses it. These are the parts of `guard-writes.py` that read the call, deny it, and guard my settings file; I cut its rules about keeping work and personal files apart:

```python
import json
import os
import sys
import time

try:
    d = json.load(sys.stdin)
except Exception:
    sys.exit(0)

ti = d.get("tool_input", {}) or {}
tool_name = d.get("tool_name") or ""
home = os.path.expanduser("~")
fp = os.path.realpath(os.path.expanduser(ti.get("file_path") or ""))
cwd = os.path.realpath(d.get("cwd") or os.getcwd())


def under(p, root):
    return p == root or p.startswith(root + os.sep)


def deny(msg):
    print(msg, file=sys.stderr)
    sys.exit(2)


text = " ".join(str(ti.get(k) or "") for k in ("content", "new_string"))
targets = [(fp, text)]

# 3. config guard
config_dir_env = os.environ.get("CLAUDE_CONFIG_DIR")
protected_settings = {os.path.realpath(f"{home}/.claude/settings.json")}
if config_dir_env:
    protected_settings.add(os.path.realpath(os.path.join(os.path.expanduser(config_dir_env), "settings.json")))
for target_path, _ in targets:
    if target_path in protected_settings or under(target_path, os.path.realpath(f"{home}/.claude/plugins/cache")):
        flag = f"{home}/.cache/claude-allow-config-edit"
        if not (os.path.exists(flag) and time.time() - os.path.getmtime(flag) < 1800):
            deny("BLOCKED: editing ~/.claude/settings.json or a plugin cache. Ask the user first. "
                 "After they approve: back up the file, run `touch ~/.cache/claude-allow-config-edit` "
                 "(valid 30 min), then retry.")

sys.exit(0)
```

`under` asks whether a path is the folder or inside it, and `text` is the content the call would write. For a Bash call there is no `file_path`; the command string is in `tool_input.command`, and the rules that read it are among the ones I cut. This excerpt guards only file edits.

Broken stdin exits 0, so the hook fails open, while the publish gate fails closed. A hook that refused on bad input could block every tool call; a safety gate that passed on bad input could publish private data. For your own gate, ask which mistake costs more: being locked out, or letting the bad thing through.

The hook is registered in `~/.claude/settings.json`, under `hooks`. These are its two entries, with my home folder shortened to `~`:

```json
"PreToolUse": [
  {
    "matcher": "Edit|Write|MultiEdit",
    "hooks": [
      { "type": "command", "command": "python3 ~/.claude/hooks/guard-writes.py" }
    ]
  },
  {
    "matcher": "Bash",
    "hooks": [
      { "type": "command", "command": "python3 ~/.claude/hooks/guard-writes.py" }
    ]
  }
]
```

The deliberate way through is a flag file I create myself, which allows settings edits for 30 minutes:

```bash
touch ~/.cache/claude-allow-config-edit
```

To write your own, take it in four steps. These are the steps my gates followed, not a script to run:

1. Read your CLAUDE.md and your skills, and list every rule an agent's judgment could skip: a cap, a gate between steps, or a choice of which model does a step. Mark the ones a script could compute.

2. For each of those, write a script with three exits: 0 pass, 1 fail, 2 invalid, meaning it could not run. Invalid never counts as a pass.

3. Write a test that runs the script on a good input and demands 0, then breaks the thing it guards and demands 1. If the good case is not green, the test is invalid.

4. Where the rule guards a tool call, wire the script as a PreToolUse hook that exits 2 with a message on stderr, as guard-writes.py does.

To watch a gate no agent can talk past, ALE is public. I no longer use it, but its verify step still shows the idea well. The [README](https://github.com/yodem/agentic-label-engineering#readme) has the install lines and a walkthrough that builds a two-task plan, starts a run, and plays an agent that submits "done" without doing the work. Only `ale verify` can mark a task accepted, and it runs the acceptance commands itself.

The README says the false "done" gets `acceptance failed: A1, A2` and T1 is rejected, and that T1 is accepted after the real work. I have not rerun it for this page.

The judge that opened 20 of 48 screenshots still writes its own count at the end of every answer. I just stopped believing it. Code counts what it opened, and a short count makes the record invalid. Find the sentence in your own instructions that an agent has already ignored once, and give it an exit code.
