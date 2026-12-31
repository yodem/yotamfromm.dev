I keep my research in Trove, a library app, and I keep running notes in Trove manuscripts. Fifteen of those manuscripts were marked `[auto-update]`, meaning Claude should add to them at the end of a task without asking.

Then I audited them. Twelve of the fifteen were frozen at the date I created them, across 42 sessions.

The instruction to update them was loaded in every one of those sessions, and it still did not happen.

That audit changed how I write my rules. A rule in my CLAUDE.md is advice competing for attention with everything else in the context. A rule that must hold every time now goes into a hook or a script, which runs outside the model.

Below are the conventions I work by, the failure behind each, and the code that enforces it, where any does.

## Three files, one rulebook

I have two Claude accounts, a personal one and a work one. At first I copied rules between them by hand, and the copies drifted.

So the rules now live in three files. A portable core holds the discipline both accounts share. A personal layer covers Trove, my hooks and my executors. An executor is an agent my planner starts to do one task; when it needs a terminal of its own, it gets one in hc, the program that keeps and lists my agent terminals on both machines and that replaced my herdr panes on 14 December 2026. A host file holds facts about one machine.

The host file imports the personal layer, and the personal layer imports the core, each with an `@` line. This is the line in the personal layer:

```markdown
@CLAUDE.core.md
```

The work account adds its own layer, which I leave out here.

These files load into every session, so they have a budget: the stack was 137 lines before the split, and a script now holds all three to 123.

The checker is `scripts/claude_md_check.py` in `machine/`, the tooling folder of my claude-skills repo. It started in an Obsidian vault that I have since retired. The repo is private, so here is the file. I cut its docstring, the three lines that reject absolute home paths in the core and shared files, and a helper that skipped blocks written by a tool I have removed. That helper is why the count below is a plain `line_count`:

```python
import argparse
import os
import re
import sys
from pathlib import Path
from typing import List, Optional

BUDGET = 123
REQUIRED_HEADINGS = ("## If you are finished", "## To close")
SHOUTING = ("MANDATORY", "BLOCKING")
PERSONAL_TOKENS = ("CandleKeep", "claude-obsidian", "WRK-", "HAR-", "Friday", "gmail")
REPO = Path(__file__).resolve().parent.parent


def line_count(text: str) -> int:
    return len(text.splitlines())


def check(core: str, shared: str, host: str, budget: int = BUDGET) -> List[str]:
    """Return failure reasons for the given file contents (empty list = ok)."""
    failures = []
    for heading in REQUIRED_HEADINGS:
        if not re.search(r"^" + re.escape(heading) + r"\s*$", core, re.MULTILINE):
            failures.append("core: missing heading '%s'" % heading)
    total = line_count(core) + line_count(shared) + line_count(host)
    if total > budget:
        failures.append("stack: %d lines exceeds budget %d" % (total, budget))
    for name, text in (("core", core), ("shared", shared), ("host", host)):
        for word in SHOUTING:
            if word in text:
                failures.append("%s: contains shouting '%s'" % (name, word))
    lowered = core.lower()
    for token in PERSONAL_TOKENS:
        if token.lower() in lowered:
            failures.append("core: contains personal token '%s'" % token)
    return failures


def _read(label: str, path: Path, failures: List[str]) -> str:
    try:
        return path.read_text(encoding="utf-8")
    except OSError as exc:
        failures.append("%s: cannot read %s (%s)" % (label, path, exc.strerror or exc))
        return ""


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--core", default=str(REPO / "config" / "CLAUDE.core.md"))
    parser.add_argument("--shared", default=str(REPO / "config" / "CLAUDE.shared.md"))
    parser.add_argument("--host", default=os.path.join(os.path.expanduser("~"), ".claude", "CLAUDE.md"))
    parser.add_argument("--budget", type=int, default=BUDGET)
    args = parser.parse_args(argv)

    read_failures = []  # type: List[str]
    core = _read("core", Path(args.core), read_failures)
    shared = _read("shared", Path(args.shared), read_failures)
    host = _read("host", Path(args.host), read_failures)
    failures = read_failures + check(core, shared, host, args.budget)
    if failures:
        for line in failures:
            print(line)
        return 1
    total = line_count(core) + line_count(shared) + line_count(host)
    print("ok %d/%d" % (total, args.budget))
    return 0


if __name__ == "__main__":
    sys.exit(main())
```

`main()` finds the core and personal layer in the repo's `config` folder and the host file at `~/.claude/CLAUDE.md`, and the four flags override them. It reads the docstring, so put a one-line one back before running it. Run bare from the `machine` folder, it uses those defaults. It prints `ok <lines>/123` and exits 0, or prints one line per failure and exits 1. Today it prints `ok 120/123`. My sync script runs it on every sync, with `$MACHINE` set to the `machine` folder and `$CLAUDE_DIR` to `~/.claude`:

```bash
python3 "$MACHINE/scripts/claude_md_check.py" --host "$CLAUDE_DIR/CLAUDE.md"
```

A second rule comes with the budget: a new rule pushes an old one out, or it becomes a hook.

This is the core's "Hard rules" section, as it stands today:

```markdown
## Hard rules
- Worktree by default when `main` is dirty or in use by another session, at `<repo>/.claude/worktrees/<name>` (`drive-wt`).
- Credentials are mine to type: a login runs in my own terminal tab (`!` has no TTY); a secret never goes through `!` (it lands in the chat):
  give me a hidden-input script (`read -s`) that writes a mode-600 env file outside repos. Secrets stay out of repos, memory and chat.
- Irreversible or outward-facing actions get my go-ahead each time, asked in one plain-text line, never through the
  AskUserQuestion dialog — except a plan I approved with a `## Publish` section (that section only) and what `drive/grants.md` allows in a personal repo.
- Harmless recommendations (reversible, local, no outward action): do them, then report.
- When a hook blocks you, ask me. Do not route around it.
```

## When prose rules did not hold

Two of my rules failed as prose, and both became hooks. One of them is still a hook.

The first was the manuscripts. The fix was a Stop hook, `manuscript-nudge.py`, which Claude Code runs whenever Claude is about to stop, with a JSON object on stdin. This is the whole hook after its docstring:

```python
import json
import re
import sys

try:
    d = json.load(sys.stdin)
except Exception:
    sys.exit(0)

if d.get("stop_hook_active"):
    sys.exit(0)

tp = d.get("transcript_path")
if not tp:
    sys.exit(0)
try:
    t = open(tp, encoding="utf-8", errors="ignore").read()
except Exception:
    sys.exit(0)

used = re.search(r"\b(?:ck|trove) (items (read|toc)|marketplace|shelf)\b", t)
wrote = re.search(r"\b(?:ck|trove) (ms |items (append|put|create|edit))|"
                  r'"subagent_type"\s*:\s*"trove:book-writer"', t)
if used and not wrote:
    print(json.dumps({
        "decision": "block",
        "reason": (
            "The library (trove, formerly ck) was read this session but no manuscript was "
            "updated. If the task produced a durable insight, read the book's guide (`trove ms list` -> "
            "`trove ms show <id>`), start the Agent tool with subagent_type trove:book-writer and give it the book, the "
            "section and the exact text (no dated entry; never write to Trove yourself), then post a one-line notice. "
            "If nothing durable came out of it, say so in one line and stop."
        ),
    }))
sys.exit(0)
```

It reads the session transcript at `transcript_path` as plain text. If the session read the library but wrote nothing back, it prints a block decision, and Claude carries on with the reason as its next instruction. It blocks only once: on the second try `stop_hook_active` is true. Any error exits 0, so a broken hook never traps a session.

A second Stop hook, `close-reminder.py`, follows the same pattern for closing a session. It blocks once per session, and only when the session did real work, has no row in my close ledger, and my last message reads as a wrap-up.

The second rule kept my work notes and my personal ones apart. My notes say only that the prose rule "wasn't reliable"; I did not record which note landed in the wrong place, and I have no count of what the guard has caught since. So I wrote `guard-writes.py`, a PreToolUse hook that ran before every file edit and shell command.

I retired that guard on 3 November 2026. I did not write down why. Narrower guards do part of its job today: one asks me before an edit to my settings files, one refuses a write from my personal account into my work repos, one refuses a commit that adds a work task number to work code, and one lets text into Trove only through a single writer agent. Plugin caches are still unguarded, and so are settings changed through a shell command.

The manuscript hook lives in `~/.claude/hooks/` and the close reminder in my machine tooling folder. Both are registered under `Stop` in `~/.claude/settings.json`. Each runs through `python3`, so the files need no executable bit. In this excerpt my home folder is written as `~`, and I left out every other hook:

```json
"Stop": [
  {
    "matcher": "",
    "hooks": [{ "type": "command", "command": "python3 ~/.claude/hooks/manuscript-nudge.py" }]
  },
  {
    "matcher": "",
    "hooks": [{ "type": "command", "command": "python3 ~/.claude/skills/machine/hooks/close-reminder.py", "timeout": 10 }]
  }
]
```

The guard had grown in steps before it went. A rule that kept each account out of the other's folders went once a wrapper chose the account at launch. Then I added a shell rule for `trove` writes: the personal account could not create a book whose title marks it as work material, and the work account could not write to my personal books. After a cross-harness review, in which a different agent reads the diff, I closed two ways around it: a `HOME=` override and a command split with a backslash.

## Delegation and model choice

My core used to send every goal through `/work`, a ten-stage process I had built, and coding tasks through a lighter `/task`. I ran trials on real backlog items, scored by hidden tests the agent could not see.

Plain Opus passed the same hidden tests as both. Across the two trials, `/work` and `/task` took 1.1 to 2.8 times as long as plain Opus and cost 1.6 to 2.6 times as much.

In the first trial, plain Opus fixed four bugs in 7 minutes for $2.46; `/work` took 53 minutes and $8.92 on the runs that counted. The dollars are notional, computed from tokens. The full trial is on [its own page](/developer/blog/hidden-tests-trial/).

So I retired both. My core's delegation section now starts with plain Opus; its "2-3×" rounds the trial ranges. The excerpt is the core as of 18 November 2026; its executor line has changed since: today, on my personal account, Codex, Antigravity or Claude builds and Cursor only reviews:

```markdown
- Default is plain Opus. A question, a one-line diff or a one-sentence goal is answered inline.
  (`/work` and `/task` are retired, 2026-10-20: trials showed equal quality at 2-3× the time and cost.)
- A goal: run `/drive <goal>` (size → ground → brainstorm → plan with checked steps → build → verify → review).
- Every Agent call sets `model`: Haiku 5.5 for mechanical work, Sonnet 5.5 for judgment and review, Opus
  for planning and hard calls. Every non-trivial diff gets one cross-harness review with `/code-review-x`
  before it is called done.
- One subagent per coherent batch; a lookup or quick edit stays in the main context. Route through a
  matching specialist skill before working by hand. Executor guidance travels in the agent prompt:
  goal, files, acceptance check, constraints.
- Panes get a spec file path plus 2-5 checkable acceptance criteria, never pasted prose. Coding executors
  include Antigravity and Cursor agents (`herdr-exec.py start --kind agy|cursor`, Mac host until installed on the
  dev server) beside Claude and Codex; spread independent coding batches across them. Pick the engine, model and
  effort with `exec-pick` (`machine/config/executors.json`); never hand-pick a `-fast` model.
```

A goal starts with one skill. `<goal>` is the goal in one sentence:

```prompt
/drive <goal>
```

`/drive` runs as a lead: the orchestrating session that plans the work and hands parts of it to subagents. A subagent without a `model` inherits the lead's model, so naming one keeps mechanical work off the most expensive model. Before 1 December 2026 the cross-harness review worked like this: Codex reviewed a diff Claude wrote, read-only, Claude Opus reviewed one Codex wrote, a `--reviewer` flag could name a Cursor or Antigravity model instead, and a reviewer from the writer's own model family was refused. Today the default reviewer of a diff Claude wrote is Codex, with Cursor and Antigravity as fallbacks.

Update: for about a week from 1 December 2026 executors were Claude only; since 9 December my personal account builds with Codex, Antigravity or Claude again, Cursor only reviews, and my work account builds on Claude with Codex reviewing. Before 1 December, Cursor and Antigravity agents ran in herdr panes too, and a script, `exec-pick`, chose the engine, the model and the effort from a roster in `executors.json`, so no model decided it and I never picked one by hand. The roster held a Grok model and a small Composer model (only for tiny jobs) on Cursor, a Gemini model on Antigravity, Codex, and Claude on Sonnet, or Opus for the largest jobs. If the first choice could not run, a fallback chain tried the next engine.

Prose cannot stop a runaway fan-out, so the backstop is two caps in the `env` section of the same settings file:

```json
"CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS": "8",
"CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH": "2"
```

No incident lies behind 8 and 2; I set them, I did not measure them.

## Worktree by default

I used to run my agents in herdr, one pane per agent. Its sidebar gained a live alert column, and within an hour it was firing again and again.

The collisions it caught were two of my own interactive Claude Code sessions writing to what was then my vault repo at the same time. Two agents on one checkout race the git index, stage each other's half-finished edits, and land rebases on a tree that moved underneath them.

That day I designed a hook that would block writes in a main checkout; I have not built it, and the design is in [the worktree post](/developer/blog/worktree-isolation/). Today the rule is one line in my core, plus a warning my executor script, `herdr-exec.py`, prints when an executor would start in the planner's own checkout.

The warning gives the way out. `<name>` is the branch, `<ref>` the base, `<text>` a label for the sidebar, and `<new-checkout>` the folder the first command creates:

```bash
herdr worktree create --cwd "$PWD" --branch <name> \
    --base <ref> --label <text>
scripts/herdr-exec.py start <name> --cwd <new-checkout>
```

Since the move to hc I make the worktree with my own script, `drive-wt <repo> <name>`, and `herdr worktree create` above is the older way. I have no count showing the collisions dropped.

## Credentials are mine to type

During one audit, a subagent I had sent to check for secrets printed secret values into its transcript twice: its masking missed commented-out lines, and once it piped a value into `python3 -c`.

The rule in my core: credentials are mine to type. A login is a step I run myself in my own terminal tab. Claude Code's `!` prefix, which runs a shell command from the prompt, gives a login no terminal to type into, so I don't use it for one.

The rule also says that a secret value never goes through `!`, because it lands in the chat. Claude gives me a hidden-input script that reads the value with `read -s` and writes a mode-600 file outside any repo.

What enforces this is thin. My settings deny Claude reads of `~/.aws/credentials`, `~/.ssh/`, `~/.gnupg/`, `~/.netrc` and `~/.npmrc`. There is no hook that stops a secret from being written to a file. The rule plus that deny list is what I have.

## Verify before claiming

In one weekly review of my dev server, the week's one real executor run had ended `idle`, never `done`, its branch 2 commits ahead of main with 1 dirty file. The same review found 4 finished task worktrees nobody had removed.

An executor waiting on a prompt it does not recognise looks like one that has finished. So a settled state is never proof, and every task ends with this checklist, under the heading the line checker requires:

```markdown
## If you are finished
For work that changed files or ran a job (a question just gets its answer):
1. Re-check each acceptance criterion against evidence produced this turn; report failures with output.
2. Close what you opened: accepted executor panes (`herdr-exec.py close <name> --accepted`), background
   processes, and worktrees you created: `wt-sweep --apply --idle-hours 0 --only <path>` (removes only if every guard passes).
3. No final answer while a recommendation is open: do every one I'd say yes to first (gated ones: ask, as a
   question, not a recommendation). End with `Done:` / `Next:`, where `Next:` holds only work for later sessions.
   If that work needs nothing from me, open the session through hc with a self-contained prompt, name it, then close this one.
```

I once drafted a 50-line stack that dropped this rule, on the theory that Claude already does it. First I searched 69 sessions from 21 days for times I had enforced a dropped rule by hand, and found 5, across 3 rules. In two of them I still had to type "what test did you run?", so the next draft put the rule back. I have applied neither draft.

Since 12 November 2026 a hook enforces part of it. `/drive` registers a TaskCompleted hook, `task-gate.py`, that runs each step's checks from the committed plan and refuses the completion with exit 2 when one fails. It covers only `/drive` tasks in my personal profile. Around it sit the lead, who re-runs every check itself, and the cross-harness review.

Weekly reviews also caught a quieter failure that nothing guards against: plugin telemetry had stopped writing for 9 to 45 days, and the review itself had once failed silently for five Fridays. Nothing alerted me then. I have since added a launchd heartbeat that alerts me after three missed checks of the dev server.

The closing step does have a check. My `/close` skill puts durable work into the right section of a current page in the matching personal book, through a single writer agent, with no journal or dated entry (my work account saves to its own wiki instead), then proves it:

```bash
close-session verify --replay
```

It re-runs the close's last check: it exits 0 only when each page holds the text the session meant to write, and 1 when something was not saved.

## Letting code judge, and keeping things reversible

The clearest case for code over a model judge came from my own trial. In one set of runs I added a fresh Opus reviewer to every run. It asked for no must-fix change on any run, while a blind Sonnet reviewer confirmed one high finding across those runs.

The hidden tests gave a pass or fail that needed no judgment; the reviewers did not.

So caps, gates and routing go into code: the line budget, the subagent caps, and `/code-review-x`, which picks its reviewer by who wrote the diff, not by asking a model.

Reversibility I enforce least. "Read before overwriting" rests on Claude Code's own rule that a file must be read before it is edited.

I did once enforce it for my settings file, where one bad edit can break every session. The guard blocked edits to `~/.claude/settings.json` and to plugin caches unless a flag file was fresher than 30 minutes.

That guard once worked against me. Claude Code's auto mode refused to let Claude touch the flag or add a permission rule for it, calling it self-modification, so an approved edit stalled until I ran the step myself. I retired the guard on 3 November 2026. A smaller one is back: it asks me before an edit to a settings file and no longer needs a flag. Plugin caches I still check myself.

## One task, one context

Building `/task` ran about 7 hours. Inside it sat a small convenience gate, a check that read shell commands, and every review round found another shell-syntax trick that slipped past it. My notes say nothing more about the gate: it was a minor part, and it ate the day.

The rule that came out of it: one review round on a convenience component, then write down its limits, and report elapsed time once a task passes about 2 hours. My rule now is to hand work over with a written summary, and after a context compaction to just go on, with no forced handoff.

## What worked, and what did not

Moving rules into code mostly worked. Today the checker, the manuscript hook and the close reminder have 58 tests between them, and they pass. The stack stands at 120 of 123 lines. One piece did not last: I retired the old write guard, and narrower ones replaced part of it.

The credential audit cost the most. I delegated it to protect secrets, and it printed them, so the values had to be treated as exposed. Masking had missed commented-out lines; the lesson is a scanner that prints fingerprints only.

Did the hook fix the frozen manuscripts? For this page I counted again, with `trove ms list` and each book's version history. The fifteen from the audit no longer exist as a set. Today seven manuscripts are active with `[auto-update]`. All seven books have more than one saved version. Six were written between 16 and 18 November; the seventh, my Jewish studies notes, was last written on 21 October.

The hook is not the only writer, since `/close` writes there too. So the count shows the rule now holds, not which part holds it.

I still use most of it: the core loads in every session, the manuscript hook and the close reminder run on every stop, and the checker runs on every sync. Gone are `/work` and `/task`, replaced by `/drive`, and the old write guard.

## Doing this in your own setup

I wrote these steps for the page, in the order I built mine.

**Step 1: audit one rule.** Pick one rule that must hold every time and count how often it held. I have no record of the command behind my audit. The check was simple: had each manuscript been written since the day it was created? Claude Code keeps each session's transcript as a JSONL file under `~/.claude/projects/`, the same file a Stop hook gets as `transcript_path`.

**Step 2: write one Stop hook** in `~/.claude/hooks/` that reads `transcript_path` and blocks once, with a reason that names the next commands. `used` and `wrote` are regular expressions over the raw transcript text: one for the action that triggers the rule, one for the action that satisfies it. I have only the Trove version, so no other example exists. Mine names these commands, where `<id>` is a manuscript's id from the list:

```bash
trove ms list
trove ms show <id>
```

**Step 3: register it** under `Stop` in `~/.claude/settings.json`, as in the excerpt above.

**Step 4: test it.** Each of my three scripts has its own test file in the repo's `tests/` folder: `test_claude_md_check.py`, `test_manuscript_nudge.py` and `test_close_reminder.py`. The helper in `tests/test_manuscript_nudge.py` writes a fake transcript into a temporary folder, runs the hook as a subprocess and returns what it printed; `HOOK` is the hook's path:

```python
def run_hook(tmp_path, transcript_text, stop_hook_active=False):
    transcript = tmp_path / "transcript.jsonl"
    transcript.write_text(transcript_text, encoding="utf-8")
    payload = {"transcript_path": str(transcript)}
    if stop_hook_active:
        payload["stop_hook_active"] = True
    proc = subprocess.run(
        [sys.executable, str(HOOK)],
        input=json.dumps(payload),
        capture_output=True,
        text=True,
        timeout=30,
    )
    assert proc.returncode == 0, proc.stderr
    return proc.stdout
```

**Step 5: budget the files** with a script like the checker above, which exits 1 when they grow past the limit.

From what I found, model choice, typing your own credentials, verify before claiming and one task per context can start as one-line CLAUDE.md rules, backed by a skill or a review. Writing notes back needs a hook. Keeping two stores apart and protecting the settings file I first put in a hook, later retired it, and now cover again with narrower guards. A budget or a cap needs a script or a setting.

I started from 12 frozen manuscripts out of 15 and an instruction that sat unused in every session. Today six of the seven were written in the past three days. Start with the audit: pick one rule, count how often it held, and let that number tell you whether it needs a hook.
