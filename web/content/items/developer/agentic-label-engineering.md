---
mode: developer
type: project
title: "agentic-label-engineering (ALE)"
summary: "A retired command-line tool in which only `ale verify`, after running a task's acceptance commands itself, could mark an agent's work done. What it was, how labels, the event log and the watchdog worked, and why it did not pay off."
category: ai-enablement
tags: [cli, multi-agent, open-source, mit, orchestration, failure]
lang: en
status: published
outcome: failed
publishedAt: "2026-10-22"
createdAt: "2026-09-20"
updatedAt: "2026-11-04"
comments: false
source: { kind: manual, ref: "GH yodem/agentic-label-engineering at bafa860 (README, CHANGELOG, EXECUTOR.md, analyze_thresholds.json, bin/ale-exec); trial figures from site page hidden-tests-trial", note: "Archived and not maintained. Describes the design as of that commit; trial figures from the hidden-tests-trial page." }
image: {"src": "/media/agentic-label-engineering/cover.webp", "alt": "A row of small cardboard boxes, each with a paper label tied to it, and a rubber stamp pressing a turquoise check mark onto one label only", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): agentic-label-engineering (ALE)\nCentral idea: A command-line tool for multi-agent coding work: each task gets a typed label, and only the tool, by running the task's acceptance commands itself, can mark the task done.\nShow this one concrete image from the text: a row of small cardboard boxes, each with a paper luggage tag tied to it, and one rubber stamp pressing a teal tick onto a single tag\nWhy this image (the sentence or idea it illustrates): every task gets a typed label, and only ale verify, which runs the task's acceptance commands itself, can mark it done\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

`ale` (Agentic Label Engineering) is a public, MIT-licensed command-line tool for multi-agent coding work. Its one rule is that no agent can mark its own task done: only `ale verify` can mark a task accepted, and only after it runs the task's acceptance commands itself. I built it, ran it under my own orchestration process for a while, and then retired it: it did not work out. The repository is archived and I do not maintain it. This page describes what it was and why it did not pay off.

## The problem it answers

When several coding agents work from one plan, the weak point is the word "done". An agent can say it finished while the tests fail, edit files it was never meant to touch, or stall with nobody noticing. The obvious fix is another model checking the first, but a reviewer can check the wrong thing: a report that says "blocked" can be true while the target file is untouched. So ALE's design rule is that if a rule, a check or an exit code can decide, no model call is added.

Three words recur. The lead is the main agent session that runs the plan and hands out tasks. An executor is a worker agent that takes one task. A harness is the program that runs a coding agent: Claude Code, Codex or Pi.

## How a run works

**The orchestrator writes a label per task.** A label says who should do the task, which files it may change, and the 2 to 5 shell commands that prove it is finished. ALE reads a plan literally: `Files:` lines become allowed paths, `Run:` lines become acceptance checks, and `Depends on Task N` becomes a dependency. `ale plan bake` writes an `ale-label` block under each task heading and then exits non-zero, listing what it cannot decide. The lane (`inline`, `workflow` or `pane`) and the reason for it are always the planner's call, because no classifier picks them.

**Every claim goes into an append-only log.** A claim, a heartbeat and a submission are each one line in `events.jsonl`, and the state of every task is computed from that log, never stored. A claim is a lease that lives while heartbeats arrive. Events that need authority, such as an acceptance, count only when they are written with no agent id, which means the lead or the CLI wrote them, not a worker.

**Only `ale verify` accepts.** The executor submits with a summary. The verifier then runs the acceptance commands itself. A task that fails goes back with the failure output, and `ale integrate` merges an accepted task's branch. A check passes or fails on its exit code alone.

**A watchdog with no model in it.** `ale watchdog` flags a stale lease, a claim stuck without progress, a run past its maximum duration, a task left submitted that nobody verified, and a task past its maximum attempts. It exits non-zero when it finds a breach.

**Wrong labels are changed by command.** When an acceptance command is itself wrong, you do not edit the label file. `ale relabel` changes a rejected task's field and `ale reopen` comes first for an accepted or failed one; `ale rescope` widens the allowed paths. Each records a reason.

```bash
ale reopen --task <task> --reason "<why>"
ale relabel --task <task> --field acceptance --json --value '<2-5 checks>' --reason "<why>"
ale rescope --task <task> --add-path <glob> --reason "<why>"
```

The executor side is a short protocol that ALE hands every worker, from `EXECUTOR.md`:

```prompt
9. When the acceptance commands in your label pass on your machine:
   `python3 -m ale submit --task <task> --agent <agent> --summary "<what changed and how you checked it>"`.
10. You cannot mark a task accepted. The verifier runs the acceptance commands itself. If it rejects, the next
   attempt receives the failure output.
```

## The parts

**Executors.** A label's executor names a harness. Code, not a model, picks how it runs: in the lead's session as a subagent, headless through the `ale-exec` wrapper, or in a herdr pane (a terminal multiplexer pane the lead can watch) for a pane lane or a remote host. A roster file, written by `ale setup`, maps each role and model tier to a harness and a model, so a new model is a one-line change.

**Hooks per harness.** ALE enforces its rules through each harness's hooks. The README states the shipped status honestly: on Claude Code the path guard, automatic heartbeat and stop gate are enforced. On Codex the adapter has no stop entry and no entry after each tool call, so `ale verify` is the only backstop there. On Pi the stop gate is advisory.

**The eval loop.** ALE scores its own runs. `ale analyze` grades every indexed run against bars committed in `ale/schema/analyze_thresholds.json`, for example 0.7 for first-pass acceptance and 0.9 for tasks whose paths were checked. `ale eval cases --ci` replays `evalcases/cases.jsonl`, a regression suite where each case is a real run failure. Both exit 1 on a breach.

**The Claude Code plugin.** It adds the executor hooks, the `/label-layer` and `/ale:board` skills and an `/ale-board` status mod, and calls the `ale` CLI. An optional judge can collect second-opinion votes on labels from an external command. It is off by default and runs in shadow mode, so it never changes a decision.

## Its limits

**Codex has no stop gate.** On Codex nothing at the hook level stops an agent that quits early; `ale verify` is the only backstop.

**The roster's concurrency cap is not enforced.** `cost_gate.max_concurrent` is part of the roster schema but nothing enforces it yet.

**It is not a sandbox.** Acceptance commands run with `shell=True`, so labels are code: run only labels you or your orchestrator wrote. `agent_id` is self-asserted, so the log guards against accidents and honest mistakes, not against a malicious local process that forges events. It is POSIX only and local filesystems only.

**The case it was built for was never tested.** My trials never ran several executors in parallel, long unattended runs or remote panes. The cost figures below are about my daily flow only.

## Why it did not work

No. I retired it, along with the `/work` process that leaned on it, because plain Opus matched the process on hidden tests in a fraction of the time. In a pre-registered trial on four real bugs from my plugin backlog, scored by tests the agents could not see, every included run passed every hidden test. The `/work` setup with ALE under it took 53 minutes and $8.92 in notional dollars, against 7 minutes and $2.46 for plain Opus. The dollars are token counts at API prices on subscription plans; the full protocol and numbers are on the [hidden-tests trial page](/developer/blog/hidden-tests-trial/). It was one run per cell on four tasks, not proof.

Looking back, the cost sat in the structure around the check, not in the check itself. Every plan had to be baked into labels, every gap the bake listed had to be filled by hand, and every task needed a lane and a written reason before any agent started. That overhead pays off only when many executors run at once, unattended, on remote panes, and that is exactly the case my trials never reached. In my real flow one lead worked with a few subagents in a session I was watching, so the labels, the leases and the watchdog guarded against failures I could already see. The hooks were also uneven across harnesses: on Codex the verify step was the only backstop anyway. What survived is the part that needed none of the machinery.

The idea I kept is the verify step, without the labels around it. It lives as two lines in my own lead prompt, and works as a prompt on its own:

```prompt
A subagent's report is not evidence. Before marking a task done, re-run that step's checks yourself and
run `git status` and `git diff --stat`, then compare the diff to what the step should have touched.
```

The code stays public at [yodem/agentic-label-engineering](https://github.com/yodem/agentic-label-engineering) for reference.
