---
mode: developer
type: post
title: "I read phalanx's source before I ran it"
summary: "My catalogue held 64 AI tools and I had tested none, so I put one multi-agent orchestrator through a source read and two free test tiers. Its documented first command would have written a file into my own slash-command folder without asking; its stall monitor was worth copying."
category: ai-workflow
series: { slug: measured-trials, order: 1 }
tags: [experiments, orchestration, open-source, security, multi-agent]
lang: en
status: published
aiAssisted: true
publishedAt: "2026-08-28"
comments: false
sample: false
source: { kind: manual, ref: "Trove WoW cmxso6aem2d6f0lmz36xdq8w7 p264", note: "WoW p264 (Phalanx Trial, 2026-08-28): 64 catalogued tools, 14 orchestration-relevant, none tested; claims recorded before reading; four safety questions answered from source; the bare-launch path writes a global commands file and overwrites it on update without a prompt; 615 unit tests; 3 stars, single author, five days of commits five months earlier; verdict Pilot; what to steal (liveness contract, debounced death with 120 s grace and 3 consecutive dead checks, artifact-aware suppression, 60 s idle-nudge cooldown, exponential backoff capped at 300 s)." }
image: {"src": "/media/phalanx-trial/cover.webp", "alt": "A closed cardboard box on a workbench, its lid slightly raised, a magnifying glass peering into the opening, and beside it a checklist of four marks", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): קראתי את הקוד לפני שהרצתי: ניסוי בכלי תזמור מהקטלוג\nCentral idea: Of 64 catalogued AI tools none had been tested; the first, phalanx, was read from source against four safety questions before any run and got a verdict of pilot: one idea worth taking.\nShow this one concrete image from the text: an unopened cardboard box on a workbench with its lid lifted only slightly, a magnifying glass peering into the gap, and a short checklist of four plain marks beside it\nWhy this image (the sentence or idea it illustrates): I read the code and answered four safety questions before running anything\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

Before I ran a single line of someone else's code, I listed one folder: `~/.claude/commands/`, where I keep my own slash commands. It held one file, `update-claude-docs.md`.

At the end of the trial I listed it again. The point of everything in between was that the second listing would match the first.

The code was phalanx, an open-source tool that runs several coding agents side by side, each in its own terminal pane. Its documented first command would have written into that folder without asking.

## A catalogue of 64 untested tools

I keep a catalogue of AI tools in Notion. When I did this trial it held 64 tools, and 14 of them were about orchestration: running and coordinating many agents at once. I had tested none of them.

One of my rules for judging claims says a single author's tool stays unverified until someone tries it. I had been listing tools as if that counted as knowing them.

The plan I wrote for the trial put it plainly: "Cataloguing has been substituting for trying."

I picked phalanx for a concrete reason. At the time I ran agents through my own Claude Code plugin, [orchestration](/developer/projects/orchestration/), in herdr panes; herdr is a terminal tool for running agents side by side.

The plugin had no crash detection: if a worker in a pane died halfway through a task, nothing noticed until I looked. Phalanx claimed to have a daemon that watched for stalled and crashed agents.

The trial was one task in a larger plan for closing gaps in that plugin, and the plan said the steps had to handle any result: adopt, pilot or reject.

## Writing the claims down first

Before I opened the source, I copied the catalogue's claims about phalanx into my notes, so that reading the code could prove them wrong:

- it works with any vendor's coding agent
- one lead agent with a pool of workers it cycles through
- roles defined in a "soul" file
- each agent in its own tmux pane
- routing that reacts to events
- a daemon that watches for stalls and crashes

Then I cloned it into a throwaway folder and read it, running nothing yet. The clone is no longer on disk, so the file names and figures here come from my trial notes.

```bash
git clone https://github.com/creynir/phalanx /tmp/phalanx-trial
```

It was a real project: 126 tracked files, an MIT license, one author. I asked GitHub for its metadata:

```bash
gh api repos/creynir/phalanx
```

The fields I read were `created_at`, `pushed_at`, `stargazers_count`, `forks_count` and `open_issues_count`. They showed 3 stars, 1 fork and 0 open issues. All its commits fell within five days, and the last was five months before my trial.

## Four questions before running anything

My plan had a step I had used on other tools: answer safety questions from the source before running anything. The plan line read:

> Check specifically: does it require an API key of its own? Does it spawn processes that outlive the trial? Does it write outside its own directory? Do not run it until these are answered

I added a fourth question: does it install anything globally?

**Does it need its own API key?** No. A search for key names across the package found nothing:

```bash
grep -rniE "api_key|apikey|ANTHROPIC_API_KEY|OPENAI_API_KEY" phalanx/
```

The tool calls no model provider; it types, through tmux, into coding CLIs you have already logged in to, such as `claude`, `codex`, `gemini` and Cursor's agent. For the other three questions I traced the code by hand.

**Does it leave processes behind?** Yes. In `process/manager.py`, each agent gets a detached tmux session through `new_session`, and `team/create.py` starts a second detached session per team for the monitor. They stay until something kills them, which is why the code has `_kill_team_monitor()`.

**Does it write outside its folder?** Yes, in two places. `process/worktree.py` puts worktrees under `~/.phalanx`, but only if a team's config asks for them. And `init_cmd.py` writes `~/.claude/commands/phalanx.md`, through a function called `install_global_skill()`.

That second write happens on one path only: running bare `phalanx` with no subcommand. If the file is already there, the next bare launch overwrites it without asking.

**Does it install anything globally?** Two ways. The README's install line, `uv tool install phalanx-cli`, puts the tool itself on your PATH; I skipped it and ran from the clone. Beyond that, only the bare launch adds files outside the clone.

## The one command I would not run

The README's Quick Start begins `phalanx --auto-approve --backend claude ...`, which is the bare launch. A new user following it would get a file written into their slash-command folder, the one from my opening listing, without a warning.

So I set a guard for the rest of the trial, and wrote it in my notes in one line:

> only `init`/`team`/`agent` subcommands, never bare `phalanx` (the one path that touches `~/.claude/commands/`), and no `worktree` config (the one path that touches `~/.phalanx/worktrees/`)

Each rule closed one of the paths the source read had found.

## A baseline, then the cheap tests

Before running anything I recorded what my machine looked like, so I could prove later that the trial left nothing behind:

```bash
ls ~/.claude/commands/
ls -ld ~/.phalanx
tmux ls
pgrep -fl phalanx
```

The folder held its one file. There was no `~/.phalanx`, no tmux server and no phalanx process.

I split the testing into two tiers, both with no model calls and so no cost.

**Tier 1 was its own install and unit tests.** `uv sync` builds a local environment inside the clone and nothing outside it:

```bash
cd /tmp/phalanx-trial && uv sync
```

It installed 18 packages. Then, from the clone root, the unit tests, leaving the end-to-end suite for later:

```bash
uv run pytest tests/ --ignore=tests/e2e -q
```

615 tests passed in about two and a half minutes. Along the way uv downloaded its own copy of Python into its own cache, which is uv's normal behavior, not phalanx's.

## A packaging bug and a fake model

The end-to-end suite did not start. Plain `pytest tests/e2e` failed while collecting tests, with `ModuleNotFoundError: No module named 'helpers'`.

The cause was in the repository. The suite's `conftest.py` imports `helpers` by bare name, but an `__init__.py` in the same folder turns it into a package, and that changes where pytest looks for imports.

The workaround was to run pytest from inside `tests/e2e` with that directory on `PYTHONPATH`. This command, and the one after it, start from the clone root, `/tmp/phalanx-trial`:

```bash
cd tests/e2e && PYTHONPATH=. uv run --project /tmp/phalanx-trial pytest
```

I recorded it as their bug, not my setup's.

**Tier 2 was the mechanism itself, still free.** The suite ships a fake backend: in place of a model CLI, it runs a bash script in the tmux pane that can act out five behaviors: complete, crash, stall, block and escalate.

That meant the real code could start real tmux sessions, watch them, and react to a crash, with no model on the other end. I ran the tests that bore most directly on the crash and stall claim, plus one full team lifecycle:

```bash
cd tests/e2e && PYTHONPATH=. uv run --project /tmp/phalanx-trial pytest test_v1_e2e.py test_team_workflow.py -v
```

9 passed, in under a second. Among them: a dead agent detected after a crash, an automatic restart, a corrupted screen buffer, a rate limit, an agent that quietly exited to a bare prompt, and a lead and worker team created and stopped.

Then I ran the four baseline commands again. No tmux server, no phalanx process, no `~/.phalanx`, and `~/.claude/commands/` still held only `update-claude-docs.md`.

## What I left out, and why

I did not run a team with a real model doing real work. On that machine only `claude` was installed:

```bash
which codex
```

It found nothing, and there was no `gemini` or Cursor agent either. So a live run could not test the claim about mixing vendors anyway.

It would also have spent subscription usage to learn little more about the monitor, which the fake backend had already exercised for free.

I wrote the cost next to the result. The monitor was proven against scripted behaviors, not the unplanned ways a live session stalls, and the multi-vendor claim rests on my reading of the backend registry and the README's example config.

## The verdict: a small pilot

**What held up.** The stall monitor is real. It is a state machine with five states: running, blocked on a prompt, idle past a timeout, stalled, and dead.

A set of registered detectors reads the pane's screen for known situations: a permission prompt, a rate limit, or a ghost shell (the agent has exited and the pane is back at a bare prompt).

My nearest equivalent was a herdr setting that times out a single prompt delivery after 5 seconds. That catches one failed send, not an agent going quiet over time.

It also gives each agent a named tmux session with a streamed log, and keeps state in SQLite, so a team can resume after a crash or a closed terminal. My plugin's subagents had no session I could attach to.

**What did not.** Underneath, phalanx is infrastructure only: it starts, watches and messages agents. It has no way to break a task into steps, no checks that must pass before work is handed out, and no cap on fix-and-verify rounds. Adopting it would mean building all of that on top.

It needs tmux, uv, Python 3.11 or later, and a separate login for every CLI. Unattended workers need `--auto-approve`, which skips the agent's permission prompts, so a nested agent can run any shell command in its working folder.

And it is one author, 3 stars, five months without a commit. My note called it "well-tested code from an unproven maintainer".

I ruled pilot. I could not adopt what I had never run against a live model or a second vendor, and whose documented first command writes into a global folder without asking. I would not reject it either, because the one thing my plugin lacked, supervision, held up when I drove it with a scripted fake backend in real tmux sessions.

The pilot I wrote down was small: one real, reversible task through `phalanx team create` with a single live `claude` worker, a capped runtime, a scratch repository, and the same tmux and process checks afterwards.

## What I took from it, and where it stands now

I kept the monitor's design and none of its code. I wrote down four ideas to carry into a small watcher of my own over herdr panes, with no dependency on phalanx.

- **A liveness rule.** An agent is alive when its session exists and the pane is not sitting at a bare shell, checked against the last lines on screen.
- **Death only after repeated checks.** A 120-second grace period at startup, then 3 dead checks in a row before declaring an agent dead, so a slow start is not a crash.
- **Silence after the result.** Once an agent has written its result file, most detectors stop firing, so a finished agent idling is not reported as stalled.
- **Cheap anti-spam.** At most one idle nudge per 60 seconds, and retries that back off exponentially, capped at 300 seconds.

The screen patterns would not travel: they match one terminal interface's exact text and will break when it changes. The structure around them, where each detector is registered and tested on its own, would.

Do I still use phalanx? I do not use it today, and my notes do not record the pilot being run; I have no watcher built from these ideas. Later I retired the orchestration plugin itself: plain Opus is now my default, and a goal goes through one skill, `/drive`. The [orchestration page](/developer/projects/orchestration/) tells that story.

So the comparison on this page is with a plugin I have since retired; what carries over is the routine, not the verdict, and I still use it. My notes on how I work list this trial as a worked example: read the source for traps, run the tool's own tests, exercise the mechanism for free if you can, then rule adopt, pilot or reject, with the reason written down.

## Running the same check on a tool you found

I never ran a live team, so what follows is the vetting routine, not phalanx's commands; for those, read its [README](https://github.com/creynir/phalanx#readme).

A text file with the tool's claims in it is enough to start. Clone the tool into a disposable folder and read it before anything else.

**Check what is installed.** I ran `which codex` to see whether a second vendor's CLI was there. Do the same for each CLI the tool drives and for each prerequisite it names; for phalanx those were tmux, uv and Python 3.11 or later. `<cli-name>` is the binary to look for:

```bash
which <cli-name>
```

**Check its age and use.** `<owner>/<repo>` is the tool's GitHub path. Read `created_at`, `pushed_at`, `stargazers_count`, `forks_count` and `open_issues_count`:

```bash
gh api repos/<owner>/<repo>
```

**Answer four questions from the source.** Does it need an API key of its own? Does it start processes that outlive the trial? Does it write outside its own folder? Does it install anything globally? Do not run the tool until all four have answers with file names.

I read the source myself. For an agent's first pass, here is a prompt I wrote for this page and did not run; `<repo-path>` is the folder you cloned into:

```prompt
Read the source in <repo-path> without running anything, and answer four questions, citing the file and function for each answer: does it need an API key of its own; does it start processes that outlive a run (look for where it spawns processes or tmux sessions, and whether they are detached); does it write outside its own folder (look for paths built from the home directory and for install or setup steps); does it install anything globally?
```

**Set a guard.** Write one line, like mine above, naming the subcommands you allow and the ones you won't run; any command that reaches a write outside the folder goes on the won't-run list.

**Record a baseline.** These are my four baseline commands. The first and third carry over as they are. In the other two, `<tool-folder>` is the folder the source said it writes to under your home folder, and `<tool-name>` is its process name:

```bash
ls ~/.claude/commands/
ls -ld <tool-folder>
tmux ls
pgrep -fl <tool-name>
```

**Run its own tests, then any fake backend it ships.** The test command is in its README or its CI config; for a Python project, my `uv sync` and pytest lines above are the example. If a suite fails to start, find out whether the bug is theirs or yours.

**Decide.** Do not adopt on what you never ran, and do not reject what held up when you exercised it. Anything in between is a pilot, sized small and written down.

**Run the baseline again, then delete the clone folder.** If every listing matches what you recorded at the start, the trial left your setup as it found it. Mine did: one file, `update-claude-docs.md`, before and after.
