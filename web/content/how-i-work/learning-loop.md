I wrote down a rule for my agents: bump the plugin version whenever plugin files change. It went into my journal so the next session would know it too.

Within a day the same mistake came back. The rule was on the page, in plain words, and it did nothing.

That journal entry's title is the test I still use: "a journal rule is not a gate". This page is what I built after it, so a correction I make once stays made.

A few terms first. My CLAUDE.md is three files stacked together: a core that every profile on my machines imports, a shared file for my personal setup, and a short host file per machine. I call the three together the stack.

My notes live in Trove, a library service with a `trove` CLI. A Trove manuscript is a set of instructions attached to a book that tells an agent how to add to it; an auto-updated one needs no approval from me. Without Trove, any notes file with dated entries will do.

`close-session`, `work-ledger.py`, the Stop hooks, the line-budget checker and the weekly mirror are my own unpublished scripts, in a private skills repo and a private mirror repo, so I show their real code.

## Why a correction has to leave the chat

When I correct an agent, the correction lives in the conversation. The conversation ends or gets compacted, and the next session makes the same mistake with full confidence.

So the core file carries this line:

> A correction becomes a rule before the session ends: a CLAUDE.md line, a skill note or a backlog item, never only context that compaction will erase.

The idea came from an infographic of someone's public CLAUDE.md rules. I kept it because it matched my own sessions; below I show how little my data says about it.

There was a second failure. An audit of my Trove library found 12 of 15 auto-updated manuscripts unchanged since the day they were created, over 42 sessions that read them. My instructions already said to update them. Nobody did.

The third was a stale note: an audit page in my old wiki claimed findings that no longer reproduced, and a design session trusted it.

## What other people had found

Before I changed anything, I checked my register, a Trove book where I weigh other practitioners' claims by source strength and by how many independent people back them. This claim had four sources:

- **The infographic** that started it, the weakest kind of source.

- **A public post by Addy Osmani**, "Brownfield Agentic Engineering": "Every repeated correction is a missing piece of the harness... When the same review comment appears again, move it into a lint rule, hook, type, test, or skill. Keep prose for constraints that cannot be enforced mechanically."

- **A practitioner's deck** about a one-person system: "A rule only stuck once something checked it." Their count of closures reopened for missing evidence went 24, 13, 16, 14, then 1 once a weekly verifier enforced it. That count is theirs.

- **A meetup deck** that runs a retro skill over recent sessions and writes what repeats into AGENTS.md. No measurement.

The lesson matched my version-bump rule: prefer the mechanical form. My core already said so:

> Deterministic over LLM: if a step can be a script, a hook or an exit code, write it as code.

My radar, the skill that reads outside advice into that register, once applied "safe" advice to my CLAUDE.md by itself. I dropped that because it turned single unverified opinions into enforced config. Now it proposes and I decide.

## From a written rule to a check

**Step 1: write the rule where every session reads it.** The line went into the core file, which only works while the stack stays short.

**Step 2: put a budget on the stack, in code.** My shared file says the files "are reviewed, not accreted. An addition displaces a line or becomes a hook." Prose did not hold that, so a script does.

My setup script runs it on every sync. `$MACHINE` is the machine folder of my skills repo and `$CLAUDE_DIR` is `~/.claude`:

```bash
python3 "$MACHINE/scripts/claude_md_check.py" --host "$CLAUDE_DIR/CLAUDE.md"
```

This is all of `claude_md_check.py` but one three-line test that rejects home paths. `budget_lines` counts every line, blank ones included, except a block that a tool I have since removed wrote into the host file between its own markers; `--core` and `--shared` default to the files in the repo:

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
# A block CCC writes into the host file between its own markers is tool-managed, not a rule
# Yotam wrote, so it is exempt from the line budget (2026-11-04). Only a closed block is exempt;
# the content checks (shouting) still read the whole file.
MANAGED_BLOCK = re.compile(r"^<!-- CCC:([\w-]+) -->\n.*?^<!-- /CCC:\1 -->[ \t]*(?:\n|\Z)",
                           re.MULTILINE | re.DOTALL)


def line_count(text: str) -> int:
    return len(text.splitlines())


def budget_lines(text: str) -> int:
    """Lines that count toward the budget: everything outside closed CCC-managed blocks."""
    return line_count(MANAGED_BLOCK.sub("", text))


def check(core: str, shared: str, host: str, budget: int = BUDGET) -> List[str]:
    """Return failure reasons for the given file contents (empty list = ok)."""
    failures = []
    for heading in REQUIRED_HEADINGS:
        if not re.search(r"^" + re.escape(heading) + r"\s*$", core, re.MULTILINE):
            failures.append("core: missing heading '%s'" % heading)
    total = budget_lines(core) + budget_lines(shared) + budget_lines(host)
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
    total = budget_lines(core) + budget_lines(shared) + budget_lines(host)
    print("ok %d/%d" % (total, args.budget))
    return 0


if __name__ == "__main__":
    sys.exit(main())
```

It printed `ok 120/123` when I ran it for this page. My Friday review measured the stack at 123 lines one week and 117 the next, the same week I retired `/work`, so I cannot separate the two causes.

**Step 3: when prose fails, replace it with a gate.** The journal says the version-bump rule "becomes a release check and a doctor line instead". I have no code for that check here, and no count of misses since.

The frozen manuscripts became a Stop hook: a script Claude Code runs when the agent tries to end its turn, which can send it back to work. This is its registration in `~/.claude/settings.json`, home path shortened, with the `/close` reminder, described below, left out:

```json
"Stop": [
  {
    "matcher": "",
    "hooks": [
      {
        "type": "command",
        "command": "python3 ~/.claude/hooks/manuscript-nudge.py"
      }
    ]
  }
]
```

This is `manuscript-nudge.py` after its imports. It reads the transcript, looks for a library read and a manuscript write, and blocks the stop once:

```python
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
wrote = re.search(r"\b(?:ck|trove) (ms |items (append|put|create))", t)
if used and not wrote:
    print(json.dumps({
        "decision": "block",
        "reason": (
            "The library (trove, formerly ck) was read this session but no manuscript was "
            "updated. If the task produced a durable insight, run `trove ms list` -> "
            "`trove ms show <id>` -> `trove items append <book-id>` with a Changelog line, "
            "then post a one-line notice. "
            "If nothing durable came out of it, say so in one line and stop."
        ),
    }))
sys.exit(0)
```

The `stop_hook_active` test lets the second try stop. The last sentence of the reason matters: a hook that forces a write every time teaches the agent to write filler.

Without Trove, point the first pattern at a read of your notes folder in the transcript and the second at an edit to a file in it.

**Step 4: prove the check can fail.** A check that already passes before the work proves nothing. My `/drive` skill, which runs one goal from sizing to review and which you do not need here, has a hook for this, `red-first.py`: when a plan's task is created, it runs each `check:` line once and refuses the task if one already passes. It is a trial from 2026-11-12 and is not registered in my settings, so it runs only when I turn it on by hand.

When a cross-harness review (a different model family reviewing Claude's diff: Codex by default, Cursor or Antigravity as overrides, until I stopped using Codex and Antigravity on 1 December 2026) finds the same thing twice, it becomes a regression test before the next round.

**Step 5: record what got in the way.** `/close` writes one JSON line per session to `~/.claude/analytics/work-ledger.jsonl`, a quick question included. `<name>` is the project; the rest are the options:

```bash
python3 ~/.claude/scripts/work-ledger.py add --project <name> --task "<one line>" --goal "<what I was trying to get done>" --kind <answer|direct-edit|bug-fix|feature|new-system|refactor|docs-research|ops|other> --account "$ACCOUNT" --session-id "$SID" --mode <single|batch|workflow|research|ops> [--outcome partial|abandoned] [--friction "..."] [--corrections "a; b"] [--learned "..."] [--skills a,b] --post-worthy yes|no [--post-why "..."]
```

My own words go into `--friction` and `--corrections` when I said them. This is one real row, with its session id removed:

```json
{"ts": "2026-11-06T14:02:38Z", "date": "2026-11-06", "project": "yotam-site", "task": "Layout gate in /content:publish-check: builds with drafts, opens the draft at 375px and 1280px, blocks on side overflow or serious axe violations", "mode": "single", "outcome": "done", "artifacts": null, "time_min": null, "cost_usd": null, "friction": null, "notes": null, "goal": "Do the recommendation: catch layout breaks like the kant post before a draft is published", "kind": "feature", "account": "work", "learned": "Browser-level checks need a pid lock on their dist dir; two concurrent next builds wipe each other", "skills": ["close", "code-review-x"], "post_worthy": "no"}
```

Its `week` subcommand lists friction that repeats, the same text twice or on two dates, as automation candidates, at most one to pick per week. When I ran it for this page, nothing had repeated in the last seven days.

## Saving before the session ends with /close

The end of a session was where durable work evaporated. `/close` is a skill that splits the job: a script decides where things go, the model decides what is worth keeping.

First the skill notes the start time and asks `close-session` for a plan:

```bash
date -u +%Y-%m-%dT%H:%M:%SZ
close-session plan --cwd "$PWD" --json
```

This is the plan's output in this site's repo, cut to one of six manuscripts, ids replaced, three keys that are empty on my profile removed:

```json
{
  "profile": "personal",
  "identity": "ok",
  "manuscripts": [
    {
      "id": "<id>",
      "title": "Personal · Way of Work & AI Practice",
      "updatedAt": "2026-10-12T08:53:45.703Z",
      "itemId": "<book-id>"
    }
  ],
  "ck": "ok"
}
```

Next the skill records the session: the ledger row from step 5 above, always, so every exit comes after it. Then `close-notes.py` prints every turn where I corrected the agent or gave a rule, and each one is filed (a CLAUDE.md line, a skill note, a manuscript entry or a backlog item) or skipped with a one-line reason. The skill says: "The list over-flags on purpose; a skip with a reason is fine, a silent drop is not."

Then the model decides whether anything durable happened: "If the session was a quick question or a lookup, say 'Nothing durable to save' and stop here", but only when every listed turn has a reason. In a work-profile session this skill saves to my employer's team wiki instead of Trove.

Otherwise it reads each touched manuscript's instructions first. `<id>` is a manuscript id from the plan:

```bash
trove ms show <id>
```

It appends one dated entry, newest first, then checks its own work. `<START>` is the time from the first step:

```bash
close-session verify --since <START> --cwd "$PWD"
```

Verify passes when a book was updated since the start and holds an entry heading dated that day or later:

```python
ENTRY_HEADING_RE = re.compile(r"^#{3}\s+(\d{4}-\d{2}-\d{2})\b", re.MULTILINE)
```

So an entry starts with `### YYYY-MM-DD`. Exit 0 means saved; anything else means not saved, the wrong account or Trove unreachable. Where the session has a task list, the skill also creates a `close: verify` task, and a TaskCompleted hook refuses to mark it done unless `close-session verify --replay` passes, so "done" cannot be claimed over a close that saved nothing.

Without Trove, the plan becomes the list of notes files a project writes to, and verify checks that one changed since the start and has a `###` heading with today's date.

Two more hooks catch a session that skips the close. A Stop hook, `close-reminder.py`, blocks the stop once, only when the session did real work, has no ledger row, and my last message reads as a wrap-up, such as "ok close" or "thanks, bye". A SessionEnd hook, `close-session-end.py`, sends one notice when a session ends with real work and no ledger row. The close script also has a nudge mode for a session with three or more file edits and no verify; I never registered it, so it is built but not running. The tests of `close-session`, the two close hooks, the stack checker and the manuscript hook, 148 in all, passed when I ran them for this page.

## One review every Friday

Rules decay: a line that was true a month ago keeps steering every session. So once a week a job reads how I worked and tells me what to change.

Until 2026-10-27 that was a launchd job, `weekly-work-review`, that asked one Sonnet session to read my notes and write one dated entry on the Way of Work journal page. Its launchd file is retired, renamed with that date, and its script sits unscheduled in `~/.claude/scripts`. Its replacement is the weekly mirror, which has its own repo.

The mirror is a launchd job on my Mac that runs on Fridays at 09:00, unattended, and reads both of my Claude accounts. Each recurring report is one page with a week switcher, not a new page every week. Home paths are shortened to `~`, which launchd does not expand; on Linux any weekly scheduler that runs the script with bash does the same:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.yotam.weekly-mirror</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>~/dev/work-mirror/mirror/weekly-mirror.sh</string>
  </array>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Weekday</key>
    <integer>5</integer>
    <key>Hour</key>
    <integer>9</integer>
    <key>Minute</key>
    <integer>0</integer>
  </dict>
</dict>
</plist>
```

The script's header comment names the pipeline: facts, an Opus analysis, a Codex verify (the one step still on Codex; the build executors moved to Claude on 1 December 2026), one Opus revision round for the findings Codex dropped (re-verified by Codex), a gate, a Sonnet publish and a Work log entry. Code does the counting and the checking, and the models read in between. These lines are from it, with the options of the Codex call cut; `$HERE` is the script's folder, `$RUN` the folder of this week's attempt and `$REPO` the mirror's repo:

```bash
step facts python3 "$HERE/facts.py" --end "$END" --run-dir "$RUN" --remote "$MIRROR_HOME/remote"
step context python3 "$HERE/context.py" "$RUN"
launch analyse claude-opus-5-5 "$REPO/config/job-analyse.settings.json" "$RUN/prompt-analyse.md"
steps fence --file "$RUN/inputs/verify.json" >>"$LOG" 2>&1 || fail "verify" "codex output is not JSON"
state finalize --run-dir "$RUN" --transcript "$ANALYSE_TRANSCRIPT" >>"$LOG" 2>&1 || fail "finalize" "the gate refused the drafts"
launch publish claude-sonnet-5-5 "$REPO/config/job-publish.settings.json" "$RUN/prompt-publish.md" "$ARTIFACT_URL"
```

`facts.py` counts the week's sessions, corrections, tokens, tool calls, denials and compactions, the ledger rows and the unused skills; `context.py` gathers my CLAUDE.md stack, the last 30 days of the Way of Work journal and last week's answers. The analysis prompt opens like this, and says where the weight goes:

```prompt
You are the critic in Yotam's weekly mirror. Once a week this unattended session reads how he worked across both
of his Claude accounts and tells him, harshly and specifically, what to add, replace, remove or change. Code
gathered the facts; code will check every word you write before anything is published; Yotam answers each finding
with apply, trial or reject on a private page.
Ranking of evidence: **what the transcripts show outranks what a ledger row says.** A `/close` ledger field is never
the only support for a claim; use it only next to transcript evidence or a metric.
```

Two parts of the weekly facts keep the rules and the notes honest. One audits my Way of Work and Projects & Journals books against the week and proposes the corrected sentence for any page the week contradicts. The other is a standing challenge: it picks rules and skills, least recently challenged first, and the prompt asks this of each:

```prompt
2. `wow_challenge`: write one finding per row, no fewer than 3 (type `remove` when the proposal is to retire,
   otherwise `practice`; slug `<type>:challenge-<kebab>`). Each asks "would removing this cause a mistake? what did
   it cost this week?" with the row's evidence plus transcript evidence you find, and ends with a proposal of keep,
   change or retire. A keep proposal still names what would change the verdict (the `keep_if`).
```

The result is a private page where I answer each finding with apply, trial or reject. A trial names a metric from that week's panel, a bar and a review date, so it can be judged later. `/mirror-apply` then turns my answers into changes: it shows me its plan and waits for my go-ahead, writes the Trove changes through each book's manuscript with a read-back, and prints one `/drive <spec path>` line for every code or config change, each meant for its own session. It has run weekly since week 44; the week 48 run failed and the week 49 analysis was a retry. Its weekly page now reads the week through lenses: token efficiency, the software factory, executor routing, context management, install pruning, automation health, jobs and projects.

## Trying a tool before keeping it

A tool I built has to give more than it takes. My own multi-step process, `/work`, failed that test: on four tasks scored by hidden tests, plain Opus passed every test it passed, in 7 minutes and $2.46 against 53 minutes and $8.92.

That trial is [Four tasks, three setups, hidden tests](/developer/blog/hidden-tests-trial/), and building and retiring `/work` is [orchestration](/developer/projects/orchestration/). `/drive` replaced it.

Trials can be wrong too. In a design A/B test Stitch beat Claude Design, and my harness said Stitch was really used. It had produced 1 of 7, 1 of 5 and 0 of 4 screens. The check was counting calls, not successes.

I stopped one trial before it ran: a 50-line rule stack against my 99-line one, over 8 runs. All four exams were bug fixes in a project I had retired.

## What the evidence says about the loop

In place of that trial I ran a cheaper, read-only check. A script searched 69 sessions from 21 days, the ones I drove with at least 3 typed messages, for phrases tied to each rule.

Each pattern first matched known examples 9 of 9. Of 19 hits, read by hand, 14 were noise such as hook text, and 5 counted. The scripts were one-off files, so this cannot be repeated from here.

The 5 fell on three rules. Verify-before-claiming had 2 and route-through-a-skill had 2, all corrections I typed. A one-line Trove nudge had 1, where the model cited the rule and followed it; that shows the rule is used, but not that it is needed.

These are the four corrections as I typed them, typos included:

```prompt
you can use the skill
dont use codex, use the native skill using claude
did you run the nighly run?
What is the conclusion and what test did you run?
```

In two of those cases the rule was already loaded and I still had to ask.

The rule this page is about had 0 verified cases. The report states its limit: every session ran under the full rules, so a rule that worked leaves no trace. My transcripts cannot show the loop prevents repeats.

The Friday reviews show both sides. One found a runaway of 3,340 tasks handed to Codex, my cheaper executor. Once I stopped it, delegated spend the next week fell from $52.16 to $1.20.

Another week, session cost fell from $814.89 to $606.78, per ccusage, a CLI that totals Claude Code usage logs; both weeks are upper bounds counted the same way. I had also retired `/work` that week, so the review gets no credit.

The `/work` pipeline's ledger had no budget field for five reviews running. Nothing changed until a review noted that `/work`, which wrote the ledger, was retired, and proposed deleting the check.

A hook suggests a skill for each prompt and waits for my verdict; in those reviews unreviewed suggestions grew from 91 to 127. A bullet headed "Weekly way-of-work iteration, 2026-09-19 → 2026-09-26" stayed in my shared file, flagged two weeks running. It is no longer there; I checked on 2026-11-18.

My radar had 149 open backlog items, so a script, `backlog_cap.py`, now keeps at most 20 open.

## What I learned

- A written rule recurred within a day, so I moved rules toward checks, and the manuscript rule became a Stop hook.

- A hook that demands a write invites filler, so mine accepts "nothing durable" in one line.

- My harness reported Stitch as used; counting its screens showed the check counted calls. It must now count successful results.

- A prompt after `--allowedTools` vanished in my old Friday script, because the flag takes a list, so that script piped the prompt on stdin.

- A defect reported five weeks in a row stayed open until a review proposed deleting the check behind it.

## What I still use

**The correction rule:** still in my core file. Outside evidence and daily use support it; my own check could not measure it. It faces the same test as every line: would removing it cause a mistake?

**`/close`:** every session with real work ends with it. On a day I ran six Claude sessions side by side, each on its own project, all six passed `close-session verify`. When real work happened, `/drive` ends by suggesting `/close` and then `/clear`. Since 2026-10-26 the ledger has 244 rows over 22 days, from both of my accounts.

**The manuscript Stop hook:** registered and running. I have no count of how often it fired. The books are moving, five of seven domain books in the past week, but a script's write also moves a book's update time, so that cannot show the hook is the cause; the number that made me build it is the 12 of 15.

**The weekly mirror:** running weekly since week 44; the week 48 run failed and week 49 was a retry. It replaced the Friday work-review job, and I answer its findings on a private page.

**The work ledger:** 244 rows, and in the last seven days nothing repeated, so it has not yet shown me a repeated friction to automate. The mirror reads it only beside transcript evidence.

**Gone:** a curation script that edited my old wiki by itself, retired with the wiki, the eval ledger for `/work`, the Friday work-review job (2026-10-27) and the vault itself (2026-11-04), whose hooks and scripts moved into my skills repo.

## How to build your own

Go back to my version-bump rule. The journal's answer was a release check and a doctor line, which run whether or not anyone remembers. I have not counted misses since; a check fails the release instead of hoping someone reads the journal.

The next time you correct your agent, ask where the correction will live tomorrow. If the answer is "in this chat", the next session will not see it.

Start with three pieces, each shown above in its real form:

- **One line in your CLAUDE.md** that says a correction becomes a rule before the session ends, plus a size budget enforced by a script like `claude_md_check.py`.

- **One Stop hook** like `manuscript-nudge.py` that blocks the stop once when the session read your notes and saved nothing, and accepts "nothing durable". Its only support is the 12 of 15 audit; I have measured no result.

- **One weekly job** that counts in code first, asks a model for findings with exact changes, has a different model check each one, and leaves the decision to you.

Claude Code keeps session transcripts as JSONL files under `~/.claude/projects`, so the raw material for that weekly job is already on your disk.

Then do what I failed to do with the expired bullet: when the weekly report names a stale line, delete it that day.
