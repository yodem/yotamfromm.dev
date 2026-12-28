---
mode: developer
type: post
title: 'The job that ran while I slept: capping unattended AI work'
summary: >-
  A nightly batch job made about 22,000 headless Claude calls in three days and
  filled my weekly limit. Why each call cost so much, the same mistake in five
  earlier cases from my notes, and the three fixes: lean calls, a cap in code, a
  chosen account.
category: ai-workflow
tags:
  - claude-code
  - cost
  - tokens
  - automation
  - guardrails
  - failure
lang: en
status: published
aiAssisted: true
publishedAt: '2026-11-29'
source:
  kind: pipeline
  ref: content-runs/unattended-ai-jobs
  note: נוצר בצינור התוכן; ממתין לעריכה ולאישור של יותם
comments: false
sample: false
image: {"src": "/media/unattended-ai-jobs/cover.webp", "alt": "מונה מכני קטן על שולחן עבודה, וזרוע העצירה שלו מורדת לרוחב שורה של פתקי נייר זהים", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): The job that ran while I slept: capping unattended AI work\nCentral idea: A nightly model job ran all weekend with nothing in its code that could say enough, and filled the weekly allowance; the fix is a lean call, a cap in code and a chosen account.\nShow this one concrete image from the text: a small mechanical counter with a lever stop, set on a workbench beside a stack of identical paper slips, the counter's stop arm lowered across the feed\nWhy this image (the sentence or idea it illustrates): the cap now sits before the call, in code, and stops the feed of calls\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
updatedAt: '2026-12-11'
---
How do you let a model work through the night without waking up to find it spent the allowance you need during the day? My answer, after this weekend: A job that calls a model while nobody watches has to be cheap per call, capped in code, and charged to an account I chose on purpose; otherwise it spends the allowance I need for my own work before I notice.

I learned it the expensive way. I did not touch the computer on Friday or Saturday. On Sunday morning my personal Claude account showed its weekly limit full, three days after it had reset.

## What happened while I was away

Nothing was broken, which was the problem. On my dev server a long batch job was writing short summaries for a large library of texts, shard by shard. It rotated between engines: Antigravity (Gemini), Cursor and Claude Haiku through Claude Code's headless mode, `claude -p`. When the other two hit their quotas, Haiku was always free, so Haiku did the work.

The job's own ledger told the story. Haiku made about 22,000 calls between Thursday and Saturday, around the clock, most of them on the last two days. The weekly limit was full by Saturday afternoon. After that the job kept retrying against the quota until I stopped it.

The size of the output was the second surprise. The job wrote short summaries, yet the session logs counted about 158M output tokens over two days, and about 143M of them were thinking.

## Why each call cost so much

The calls were not expensive because of the work. They were expensive because of everything that came with the work.

A bare `claude -p` is not a bare model call. It starts the whole Claude Code harness of the user who runs it: my hooks, my plugins, my MCP servers (the add-ons that give Claude tools), the tool list and my `CLAUDE.md`. I measured one real shard through the old call shape: 105k tokens of context per call. The summaries themselves were a small part of it.

Then there was thinking. Haiku thinks adaptively, and on this task it spent about 13k thinking tokens per call to write about 600 tokens of summaries.

I ran the same two shards through a lean call shape. Context fell to 48.6k, and the cost Claude Code reports per call fell about 9×, from $0.124 per call to $0.0137 per call on the larger shard. Row counts and word counts did not change, and the output passed the job's checks.

## Nothing in the job could say "enough"

The job had a ceiling for its most expensive fallback, Sonnet. It had nothing for Haiku. The only thing that could stop Haiku was the account's own quota, and a quota stops a run only once the account is already empty.

It also had a watchdog. A cron entry ran every 15 minutes and restarted the run after a kill, at most 6 times a day. That is the right thing for a job that crashes. It is the wrong thing for a job you want stopped: killing the process was not enough, I also had to comment out the cron line.

And the account was a default, not a choice. Claude Code on the server used the account it was logged into, which was my personal one. Nobody decided that a nightly job should compete with my own work for the same weekly allowance. It just did.

## It was not the first time

When I went back through my own notes in Trove, the same family of mistakes showed up again and again, each with a different trigger.

**The tool list that loaded everything (early November).** A headless job called `claude -p --tools ""` to keep it small. That flag also removes tool search, so every MCP server and connector loaded up front: 430 tools and about 397k tokens before the first action, $1.59 per call. One flag, `--strict-mcp-config`, brought it to $0.05 per call. What exposed it was a per-call budget cap, `--max-budget-usd`, which failed the call instead of paying for it (Personal · Way of Work & AI Practice, p. 36).

**The OCR run with no estimate (mid-November).** A paid OCR job over a 385-page book made about 700 calls, about 30% of them avoidable, and drained the API budget. The rule I wrote then: before any paid run over about 50 pages or calls, state the call count and a cost estimate and ask (Personal · Way of Work & AI Practice, p. 34).

**The fan-out with no cap (late October).** One fully parallel workflow hit the monthly spend limit and 48 agents failed. Since then fan-outs go in batches of about three (Personal · Way of Work & AI Practice, p. 157).

**The session that spawned everything.** In one week a single session sent 19.9M tokens to 182 Claude subagents, and the 5-hour limit cut builds in the middle of a step (Personal · Way of Work & AI Practice, p. 32).

**The health check that said healthy.** A service had restarted 227 times under systemd while its health check reported it healthy, because "is it running" cannot see a restart loop (Personal · Way of Work & AI Practice, p. 36).

My own working rules already said it in general terms: a loop with no named end "fails slowly and bills the whole time", and caps, gates and routing belong in code, not in the prompt (Personal · Way of Work & AI Practice, p. 44). This weekend I had broken all three parts of my own rule at once.

## What I changed, step by step

**First, I stopped it properly.** I killed the runner and commented out the watchdog's cron line with a dated marker, so that nothing would restart it and I would know why it was off.

**Second, I made each call lean.** The batch call now loads no settings, no MCP servers and no tools, keeps no session, and asks for low effort. The task instructions go in as the system prompt and the input goes in on stdin:

```bash
claude -p --model haiku \
  --setting-sources "" --strict-mcp-config --tools "" \
  --no-session-persistence --exclude-dynamic-system-prompt-sections \
  --effort low \
  --system-prompt "<task instructions>" < <input-file>
```

`--setting-sources ""` skips my user and project settings, hooks included. `--strict-mcp-config` with no config means no MCP servers. `--tools ""` removes the built-in tools; that is safe here only because `--strict-mcp-config` already keeps the MCP tools out, which is exactly the trap from early November.

**Third, I put a daily cap in code.** The runner counts today's Claude calls from its own ledger, so the count survives a restart. When the cap is reached, Haiku is parked until midnight and the shard goes to another engine; a Sonnet fallback leaves the shard failed instead. The default is 1000 calls a day, and one environment variable changes it:

```bash
export JOBS_CLAUDE_DAILY_CAP=1000
```

**Fourth, I chose the account.** The job's Claude engines now run on my work seat through Claude Code's `CLAUDE_CONFIG_DIR`, set in a private env file on the server, so the nightly job no longer competes with my personal work. And it stays paused until I say otherwise, because right now I need those tokens myself.

This is the change in one picture:

```text
BEFORE
shard ─► claude -p ─► full harness (hooks, plugins, MCP, CLAUDE.md) ─► Haiku
          ▲                                      105k context per call
          └── watchdog restarts ◄── only stop: account quota empty (personal seat)

AFTER
shard ─► daily cap check (ledger, in code) ── over cap ─► park Haiku until midnight
              │ under cap
              ▼
         claude -p lean flags ─► Haiku, low effort      48.6k context per call
         account: work seat, chosen in an env file
```

*The cap now sits before the call, in code, and the account is a setting rather than whatever was logged in.*

## How I checked it

I did not trust the flags until I measured them. A small script ran two real shards from the job through each call shape and recorded the context size, the cost Claude Code reports and the output. It ran on the work seat, not the account that was already empty.

The lean output went through the job's own gates: schema, one row per reference, word limits. 4 of 5 lean runs passed. The one failure is within the old rate, since about 15% of shards failed a gate before the change too. I also added tests for the command split and for the cap counting from the ledger, ran the full suite, and had the diff reviewed by a model from a different family than the one that wrote it. Two of its findings went in: the budget is now reserved after the job's cooling wait, right before the call, and a denied Sonnet call no longer uses up the Sonnet ceiling.

## What did not work

Not everything I tried paid off, and some of the limits are still there. I would rather name them than let the numbers above look cleaner than they are.

**Thinking cannot be switched off on this model.** Neither the thinking-token setting nor the settings flag changed it. `--effort low` trims it about 20%, and that is all I got.

**`--bare` would cut more,** but it accepts only an API key, and this job is meant to run on a subscription without one.

**The cap is not exact.** A ledger row is written when a call ends, so calls in flight when the runner is killed are not counted after a restart. I documented the slack instead of pretending it away.

## A checklist for any job that runs while you sleep

I wrote this list for this page, from the cases above. It is not a script I run; it is what I now check before I leave a job alone:

```prompt
Before this job runs unattended, show me:
1. The exact model command it runs, and every flag that limits what loads (settings, MCP, tools).
2. The context size and cost of one real call, measured, not estimated.
3. The cap in code: calls or spend per day, where it is counted, and what happens at the cap.
4. Which account or key pays, and where that is set.
5. Everything that can restart it (cron, watchdog, systemd), and how to stop all of them.
6. How a quota error is classified, so it is parked, not retried in a loop.
```

## Back to Sunday morning

The weekly limit was full because a job I built did exactly what I told it, all weekend, with nothing in its code that could say "enough". The fix was small: a few flags, one cap and one setting. None of it needed a new tool. Every piece already existed in Claude Code or in my own rules; what was missing was the habit of applying them to a job before it ran alone, rather than to a session I was watching. What changed for me is the order. I now measure one call, set the cap and choose the account before a job runs alone, not after it has spent the week.
