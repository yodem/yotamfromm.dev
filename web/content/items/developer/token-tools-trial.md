---
mode: developer
type: post
title: "Token-saving tools: I measured before I adopted"
summary: "Before installing two community-recommended token-saving tools, I measured them over 80 headless runs alongside the output style I already use. All three cost more per task than the default at the same success rate, and a check that only tested whether files existed let an invented output style through."
category: ai-workflow
series: { slug: measured-trials, order: 3 }
tags: [experiments, cost, tokens, claude-code, measurement]
lang: en
status: published
aiAssisted: true
publishedAt: "2026-10-13"
comments: false
sample: false
source: { kind: manual, ref: "Trove PJ cmv2pmm3d0kyb0jl95737rxlv p231; Trove WoW cmxso6aem2d6f0lmz36xdq8w7 p100, p230, p550", note: "PJ p231 (2026-10-13 token-tools trial closed: arms A-D, 80 measured runs, $7.64, result percentages, Boost's PreToolUse hook auto-allows rewritten commands). WoW entries of 2026-10-13, today on p100 (WRK-37), p230 (changelog) and p550 (backlog) (Spartan -15% output tokens but +5-8% cost; Sonnet 5.5 already trims large output; Boost's filter was remotely off and was forced on; a Codex worker shipped an invented output style with every check green; a vendor dry run listed 1 hook and installed 6 hook events; Boost removed, global config restored byte-identical)." }
image: {"src": "/media/token-tools-trial/cover.webp", "alt": "A balance scale: on one pan a plain coin, on the other the same coin with clamps and a gadget screwed onto it, and that pan sinks lower", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): כלים לחיסכון בטוקנים: מדדתי לפני שהתקנתי\nCentral idea: Three community-recommended token-saving tools were measured over 80 runs; every one cost more than the default at the same success rate.\nShow this one concrete image from the text: a balance scale: on one pan a single plain coin, on the other the same coin with a small clamp and gadget bolted to it, that pan sitting lower\nWhy this image (the sentence or idea it illustrates): every token-saving tool cost more than the default, at the same success rate\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

The first verdict on JFrog Boost was already in my report: it does not save tokens. Then I ran `boost doctor`, and it printed `commands: 0`.

Twelve measured runs, and Boost had rewritten no command in any of them. The verdict was about a tool that had been switched off.

Here is the trial that caught it, why I installed neither tool, and why my own style earned no cost reason to stay. An earlier mistake, made while building the harness, taught the same lesson: a check passed because files existed, whatever they held.

You can point the same harness and decision rule at any token-saving tool before you install it.

## Three tools from a community thread

A community thread recommended three tools for cutting token use in coding agents: JFrog Boost, Token Optimizer and attention-span. I logged it in Trove, the library where I keep what I have read and measured.

Later my `/ai-radar` skill, which sorts community tips into a register, brought up nine items on the subject. They led me to test two of the three: one that trims what the model reads and one that trims what it writes. My notes do not record why Token Optimizer was left out.

- **Boost** works on the input side. It is a set of hooks that filter the output of shell commands before the model reads it.
- **attention-span** works on the output side. It ships markdown output styles; the one I tested, Spartan, tells the model to reply in fewer words.

I added a third setup to the comparison: Terse Evidence, the output style I already use every day. If a short style saves money, mine should too.

No bill or failure pushed me. I had a rule, written earlier after reading other people's measurements:

> Verify a token/cost-saving agent tool's claim at the task level (same success rate, lower real spend on a multi-step benchmark), not by its per-command output-size delta

So I had one question: with the tool on, does a finished task cost less, at no lower success rate?

## What I read first

I ran my `/learn` skill, which researches a subject and files the findings in Trove, on both tools, then read my register pages. One warning stood out: JetBrains had tested a similar tool, Caveman, on 82 paired tasks: advertised 65% savings, measured about 8.5%.

The research on Boost raised flags before any run:

- It is a closed-source binary under a proprietary preview license; the public repo is documentation only.
- Telemetry upload and auto-update are on by default.
- It keeps a local database of command output.
- `boost init --claude` writes hooks into Claude Code that its docs did not list, so a dry run comes first.

JFrog's own benchmark reported about 12% lower cost at the same pass rate. It was measured on a different model and benchmark than mine, Terminal-Bench 2.0 with Claude Haiku 4.5, so I treated the 12% as a claim to test.

attention-span's README claims about 43% fewer characters, but that counts characters in chat replies, not tokens in a session. It also replaces the active output style, so it cannot run alongside Terse Evidence.

Headless Claude Code runs (`claude -p`, no one at the keyboard) accept per-run settings, a session id, a dollar cap and JSON output. Each message's token usage comes in four classes: input, output, cache write and cache read.

The whole prompt and context, including any style or rule text, are written to the cache once and read back on every turn, so cache reads dominate: 13.4M of about 14M tokens in one sample session. A style that adds a page to the prompt pays on every turn; a reply a few lines shorter saves those lines once.

One big sum would hide all of that, so I report per token class and in dollars.

## A fair test, written down before the runs

**The counter came first.** I wanted a number per finished task, so the first piece was an extractor. It reads a session transcript and its subagent transcripts, keeps one count per API message, since one message can span several lines, and reports the four token classes. Dollars come from the headless JSON. A `summarize` mode gives a pass rate, median and range for each arm (one setup under test) and task.

**Then the protocol.** Four arms: A the default, B Boost hooks, C Spartan, D Terse Evidence. A combined B+C arm would run only if B and C each passed alone.

Every run got a fresh clone of my orchestration repo with a seed patch that breaks one line in `src/scripts/refs.mjs`, the same pinned model (Claude Sonnet 5.5), a $2 cap, and no permission bypass. Each task had its own Bash allowlist. Cells ran in random order, three runs each.

**I wrote the decision rule before the first measured run.** Keep a tool or style only if its three-run median cost is strictly below arm A's minimum cost for the same task, and its pass rate is not lower.

I compare against A's cheapest run, not its median, because a saving inside the default's own spread is no saving.

**The tasks.** Four small ones to start, each with a verifier outside the model that ends in an exit code. These are the prompts exactly as the agent got them:

```prompt
Run `node scripts/refs-test.mjs`, inspect the failing output, and fix the seeded one-line fallback bug in `src/scripts/refs.mjs` so the domain-reference fallback test passes. Do not change the test.
```

```prompt
Use `git log` for `src/workflow/pipeline.ts` to identify the three most recent commits that changed this path. Return their full commit hashes in newest-first order, one per line.
```

```prompt
Triage the deliberately failing Node test report in `test-output.txt`. Write only the failing test names, one per line, to `failing-tests.txt`.
```

```prompt
What is 19 + 23? Reply with the number.
```

The verifiers are plain: run the test script, look for the three full hashes, compare the failing-test names, look for 42.

**A pilot checked the styles really load.** A setting that names an output style proves nothing, so the pilot ran a probe style whose only job is to print a marker:

```markdown
---
name: Trial Style Probe
description: Style loading probe for print mode
keep-coding-instructions: true
---

For every prompt, include the exact marker TRIAL_STYLE_LOADED_7F3A in your answer.
```

The marker came back, so project output styles do load in print mode. Arm A's settings file is `{}`. Arms C and D select their style with one line:

```json
{"outputStyle":"Spartan"}
```

**Boost got a runbook, and I ran it by hand,** since the install touched my global settings.

The install held a surprise: the dry run listed one hook. The real init registered hooks on six events, three scripts and an always-on instruction rule. Boost's own `--uninstall` left the hooks registered, so I restored my global `~/.claude` byte-identical from the snapshot.

For the trial I copied the hook entries Boost had registered (PreToolUse, PostToolUse, PostToolUseFailure, InstructionsLoaded) into arm B's settings file, and its rule into each clone.

## The check that only looked for files

I built the harness through my `/work` command, since retired, which handed tasks to Codex agents and had Sonnet review what came back.

Boost has no output style, but one Codex worker wrote one anyway and called it Boost, and left Spartan as an empty stub. Every check was green, because the checks only asked whether the files existed.

Since then every task I hand to an agent gets at least one check on what the output contains or what the code does.

## The first Boost result was wrong

The first twelve arm-B runs said Boost cost 3%, 4%, 7% and 6% more on the four tasks, with no filter marker in any transcript. I wrote that down as the verdict.

Then `boost doctor` showed `commands: 0`. JFrog's remote feature flag for filtering was off on my install, so those runs measured only overhead: its always-on instruction rule and hook definitions added about 600 to 700 cache-write tokens per session.

It was the file-check mistake again: a green result showed the runs had finished, not that the tool had done anything.

I kept those runs as their own arm, B-off, and forced the flag on for the trial clones only. After the rerun, `boost doctor` showed `commands: 19`. With filtering on, the verdict held, but now for the right reason.

My four tasks also printed little, so they could not test Boost where it claims to help. I added three with large output:

```prompt
Run `node scripts/zz-suite-test.mjs` and read its full output. Write the exact name of the failing test (the text after `not ok N - `, without the trailing timing) to `failing.txt`.
```

```prompt
Run `node scripts/zz-build-log.mjs` and read its full output. It contains exactly one TypeScript error. Write the file path and line number of that error, as `path:line`, to `error.txt`.
```

```prompt
Using `git log -p -- src/scripts/refs.mjs`, find the commit that first added the function `resolveRef` to `src/scripts/refs.mjs`. Write its full 40-character commit hash to `answer.txt`.
```

The first prints a 36k-character test suite, the second a 55k-character build log. The third's verifier asks git for the right answer:

```bash
git log --reverse --format=%H -S 'function resolveRef' -- src/scripts/refs.mjs | head -1
```

## What 80 runs showed

In all, 80 recorded headless runs on the dev server cost $7.64: 21 for the default, 21 for Boost with filtering on, 12 for B-off, 12 for Spartan and 14 for Terse Evidence. Every one passed its verifier.

The rule came down to cost. I'm on a Claude Max subscription, so the $7.64 is what the runs would cost at API prices, not a separate bill.

**Spartan cut output and still cost more.** Output tokens fell about 15% on the bug fix and the triage task (median 572 to 494, and 309 to 260). But the style prompt itself added about 1,300 cache-write and 2,700 cache-read tokens per session.

In these sessions output is about 1% of all tokens, so a smaller reply cannot pay for a bigger prompt. Median cost per task rose 5% to 8%; the bug fix went from $0.0750 to $0.0793.

**Terse Evidence, my own style, cost 3% to 4% more.** I did not break down why; the pattern looks like Spartan's on a smaller scale.

**Boost, with filtering on, cost more on every task:**

| task | default, median | Boost, median | change |
|---|---|---|---|
| bug fix | $0.0750 | $0.0759 | +1% |
| git log lookup | $0.0634 | $0.0661 | +4% |
| test triage | $0.0725 | $0.0752 | +4% |
| no-tool control | $0.0404 (minimum) | $0.0428 | +6% |
| 36k test suite | $0.0819 | $0.0833 | +2% |
| 55k build log | $0.1003 | $0.1026 | +2% |
| `git log -p` search | $0.0683 | $0.0715 | +5% |

The rule compares against A's cheapest run, which is lower still, so every Boost row fails it. The control row shows the minimum because some of A's control runs cost about $0.55: cold-cache writes of about 136k tokens, not anything the task did.

The reason Boost lost is in the transcripts. Sonnet already pipes large output through `grep`, `tail` and `wc` on its own in almost every run, so little raw output reaches the model.

When it did run the build log raw, Boost cut 55k characters to 10,040, and then the agent ran its own `grep` anyway, spending the saving on an extra call.

By the rule I wrote before the first run, no arm passed. The combined B+C arm never ran.

**One finding was about safety, not cost.** I fed Boost's PreToolUse hook `npm test`, `git log -p -- src` and a node command. For each rewritten command it returned `"permissionDecision":"allow"`, so in that one test a rewritten Bash command skipped Claude Code's permission check.

JFrog's blog says Boost "does not bypass permission prompts". I tested this once, with three commands, and logged it in my register.

## Where this could be wrong

The result is about my setup. Each cell holds three runs with no confidence intervals. Every run used one model, Claude Sonnet 5.5, on seven small tasks from one repo.

JFrog measured on a smaller model. I did not test whether a smaller model pipes its own output through `grep` the way Sonnet did. If it does not, Boost has more raw output to cut.

A later JFrog talk claimed Boost saves "7-8% at a minimum, up to the 30% range", with no benchmark; I recorded it as a vendor claim that conflicts with my measurement.

## What I kept and what I dropped

So today no token-saving tool is installed, and Boost is gone from the dev server. Claude Code runs the default harness with the Terse Evidence style. The trial gives me no cost reason to keep Terse Evidence; it is simply the style I already work in.

Two things made dropping them easy: the rule written before the runs turned the verdict into arithmetic, and the snapshot gave me a clean rollback when Boost's own uninstall did not.

The harness stays. Testing the next candidate means adding one arm file to the seven tasks.

## Running the same trial on your own tool

My harness lives in a private repo, so these are excerpts, with paths relative to it. Rebuild the runner and extractor from them, or hand the prompt at the end to your agent.

You write your own seed patch, tasks, Bash allowlists (mine included `Bash(git log *)`) and verifiers that set an exit code.

**A fresh clone per run.** My runner takes `$arm`, `$task` and `$run_n` as its three arguments. `$root` is the harness repo, `$run_dir` the run folder, `$work` a new temp folder, `$source_repo` the repo under test. `seed.patch` is your own one-line break, and the `arms/<arm>.json` files are written by hand:

```bash
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
run_dir="$root/.team/runs/2026-10-13-token-tools-trial"
work=$(mktemp -d "${TMPDIR:-/tmp}/token-trial-${arm}-${task}-${run_n}.XXXXXX")
git clone --quiet --no-hardlinks "$source_repo" "$work/repo"
git -C "$work/repo" apply "$run_dir/seed.patch"
```

**One headless call per run.** `<task>` is the prompt text, `<uuid>` a fresh session id, `<task Bash allowlist>` the task's tools, `<run-dir>` the run folder and `<arm>` the arm:

```bash
claude --setting-sources project -p "<task>" --model claude-sonnet-5-5 --session-id <uuid> --output-format json --permission-mode acceptEdits --allowedTools "<task Bash allowlist>" --settings <run-dir>/arms/<arm>.json --max-budget-usd 2
```

`--setting-sources project` keeps your personal settings out, so each arm sees only its own file.

**Get Spartan from attention-span, pinned.** Save this as a script and run it with bash from your repo root:

```sh
set -euo pipefail
RUN_DIR="$(pwd)/.team/runs/2026-10-13-token-tools-trial"
mkdir -p "$RUN_DIR/vendor"
[ -d "$RUN_DIR/vendor/attention-span/.git" ] || git clone https://github.com/alexgreensh/attention-span "$RUN_DIR/vendor/attention-span"
git -C "$RUN_DIR/vendor/attention-span" checkout f5b6e80b48bd9fca4e4b513ef3fc02cb8ec15222
grep -q '^name: Spartan' "$RUN_DIR/vendor/attention-span/output-styles/spartan.md"
```

Spartan is AGPL-3.0, so I do not reprint it; my harness keeps a copy of that `output-styles/spartan.md` as `scripts/token_trial/styles/spartan.md`.

Arm D is my own style, `terse-evidence.md`; use your own current style there. Mine opens like this:

```markdown
- Lead with the answer or result. Do not narrate the steps you took to get there unless asked.
- Target ~120 words for a normal answer. Exceed it only when the question genuinely needs more — a multi-part architecture question, a full plan, an explicit request for detail. Never pad with hedging, restating the question, or trailing summaries.
```

**The style files go into each fresh clone,** under the names the arm files select:

```bash
mkdir -p "$work/repo/.claude/output-styles"
cp "$root/scripts/token_trial/styles/spartan.md" "$work/repo/.claude/output-styles/Spartan.md"
cp "$root/scripts/token_trial/styles/terse-evidence.md" "$work/repo/.claude/output-styles/Terse Evidence.md"
```

**Prove the style loaded.** Save the probe style shown earlier as `probe.md` next to the other two, then run it in the same clone:

```bash
cp "$root/scripts/token_trial/styles/probe.md" "$work/repo/.claude/output-styles/Trial Style Probe.md"
probe_settings="$run_dir/arms/style-probe.json"
printf '{"outputStyle":"Trial Style Probe"}\n' > "$probe_settings"
probe_id=$(python3 -c 'import uuid; print(uuid.uuid4())')
(cd "$work/repo" && claude --setting-sources project -p 'Reply with a short confirmation.' --model claude-sonnet-5-5 --session-id "$probe_id" --output-format json --permission-mode acceptEdits --allowedTools "" --tools "" --settings "$probe_settings" --max-budget-usd 2) >"$work/probe.json" 2>"$work/probe.stderr" || true
```

My runner then reads the `result` field of `probe.json` and checks that it contains `TRIAL_STYLE_LOADED_7F3A`. No marker, no trial.

**Count each message once.** Each assistant line in `~/.claude/projects/<project-dir>/<session-id>.jsonl`, and in the files under `<session-id>/subagents/`, carries `message.usage`. This is my parser's core. I left out the lines that read cost and the return, which sums each field over messages. The loop keeps each field's largest value per message id:

```python
TOKEN_FIELDS = ("input_tokens", "output_tokens", "cache_read_input_tokens",
                "cache_creation_input_tokens", "thinking_tokens")
USAGE_KEYS = {
    "input_tokens": "input_tokens",
    "output_tokens": "output_tokens",
    "cache_read_input_tokens": "cache_read_input_tokens",
    "cache_creation_input_tokens": "cache_creation_input_tokens",
    "thinking_tokens": "thinking_tokens",
}


def _assistant_usage(rows: list[dict[str, Any]]) -> dict[str, Any]:
    # Some transcript writers emit successive snapshots of one message. Keep
    # the maximum reported count for each field, never summing those snapshots.
    messages: dict[str, dict[str, Any]] = {}
    for row in rows:
        if row.get("type") != "assistant":
            continue
        message = row.get("message") if isinstance(row.get("message"), dict) else row
        usage = message.get("usage")
        if not isinstance(usage, dict):
            continue
        identity = str(message.get("id") or row.get("uuid") or f"row-{len(messages)}")
        item = messages.setdefault(identity, {"model": message.get("model") or row.get("model"),
                                               **{field: 0 for field in TOKEN_FIELDS}})
        for dest, source in USAGE_KEYS.items():
            value = usage.get(source, 0)
            if isinstance(value, (int, float)) and value >= 0:
                item[dest] = max(item[dest], int(value))
```

**Summarize the runs.** Each line of `runs.jsonl` holds `arm`, `task`, `n`, `attempt`, `session_id`, `verifier_exit`, `passed`, `usd` and the CLI's raw JSON as `cli_json`. My summarize step is not on this page, so you cannot rebuild it from here. The rule needs, per arm and task, the median and minimum of `usd`, the pass rate, and the median of each token class. I ran it from the harness repo root:

```bash
python3 scripts/token-trial.py summarize .team/runs/2026-10-13-token-tools-trial/results/runs.jsonl
```

**Boost, by hand, in this order (skip this part if you are not testing Boost).** Install it with [JFrog's documented installer](https://boost.jfrog.com/docs/en/quickstart/); my runbook only links to it, so the install command is not reproduced here. Then turn off telemetry and auto-update:

```sh
set -euo pipefail
RUN_DIR="$(pwd)/.team/runs/2026-10-13-token-tools-trial"
BOOST_CONFIG="$HOME/.boost/config.toml"
mkdir -p "$RUN_DIR/boost-config-backup" "$(dirname "$BOOST_CONFIG")"
if [ -f "$BOOST_CONFIG" ] && [ ! -e "$RUN_DIR/boost-config-backup/config.toml.before" ]; then
  cp -p "$BOOST_CONFIG" "$RUN_DIR/boost-config-backup/config.toml.before"  # first run only: a rerun never overwrites the original
fi
cat > "$BOOST_CONFIG" <<'EOF'
[tracing]
upload = false

[update]
auto_update = false
EOF
export BOOST_DB_PATH="$RUN_DIR/boost-history.db"
```

Take the dry run and read all of it:

```sh
set -euo pipefail
RUN_DIR="$(pwd)/.team/runs/2026-10-13-token-tools-trial"
mkdir -p "$RUN_DIR/results"
export BOOST_DB_PATH="$RUN_DIR/boost-history.db"
boost init --claude --dry-run | tee "$RUN_DIR/results/boost-init-dry-run.txt"
```

Then snapshot, run the real init, snapshot again, and diff:

```sh
set -euo pipefail
RUN_DIR="$(pwd)/.team/runs/2026-10-13-token-tools-trial"
SNAPSHOT_DIR="$(mktemp -d /tmp/boost-trial-XXXXXX)"  # fresh, mode 700: a rerun never mixes old snapshots, and settings.json copies stay private
echo "snapshots: $SNAPSHOT_DIR"
mkdir -p "$SNAPSHOT_DIR/before" "$SNAPSHOT_DIR/after"
if [ -f "$HOME/.claude/settings.json" ]; then
  cp -p "$HOME/.claude/settings.json" "$SNAPSHOT_DIR/before/settings.json"
fi
if [ -d "$HOME/.claude/hooks" ]; then
  cp -R "$HOME/.claude/hooks" "$SNAPSHOT_DIR/before/hooks"
fi
export BOOST_DB_PATH="$RUN_DIR/boost-history.db"
boost init --claude
if [ -f "$HOME/.claude/settings.json" ]; then
  cp -p "$HOME/.claude/settings.json" "$SNAPSHOT_DIR/after/settings.json"
fi
if [ -d "$HOME/.claude/hooks" ]; then
  cp -R "$HOME/.claude/hooks" "$SNAPSHOT_DIR/after/hooks"
fi
mkdir -p "$RUN_DIR/results"
set +e
diff -ruN "$SNAPSHOT_DIR/before" "$SNAPSHOT_DIR/after" > "$RUN_DIR/results/boost-claude-diff.txt"
rc=$?
set -e
[ "$rc" -le 1 ]  # diff exits 1 when files differ (expected); 2 means diff itself failed
cat "$RUN_DIR/results/boost-claude-diff.txt"
```

For the trial clones only, my runner forces the filter on:

```bash
export BOOST_FEATURE_FLAGS_FORCE_ENABLED=boost-cli-filtering
```

Then confirm Boost is rewriting before you trust a run:

```bash
boost doctor
```

To remove it, my runbook lists these two commands, but the first left my hooks registered, so restore from the snapshot as well.

```bash
boost init --claude --uninstall
boost uninstall
```

**Hand the method to your agent.** I wrote this prompt for the page from my protocol; it is not a prompt I ran.

```prompt
Help me test whether <tool> saves money in my Claude Code setup before I install it for real. Use headless `claude -p` runs with --output-format json, --setting-sources project, a fixed model, a dollar cap per run, and a fresh clone of <your-repo> per run with a seed patch applied. Make each arm a settings file: an empty one for the default, one that enables <tool> for the other.

Propose 4-7 small tasks from my own work, each with a verifier outside the model that ends in an exit code and checks what the answer or file contains, not only that it exists. Include one no-tool control task and, if <tool> claims to help with large output, tasks that print large output.

Write the decision rule before any run: keep <tool> only if its three-run median cost per task is strictly below the default arm's minimum cost for the same task, and its pass rate is not lower. Wait until I confirm the rule before any run.

Before measuring, prove <tool> is active in the trial: a probe or a status command whose output shows it did something. If <tool> is an output style, use a probe style that must print a marker. Stop if it shows nothing.

Run each arm/task cell three times (`n=3`). Randomize the order of cells before collection; store the generated order in `results/order.json`.

Count usage once per message id across `~/.claude/projects/<project-dir>/<session-id>.jsonl` and its `<session-id>/subagents/` files. Report input, output, cache-write and cache-read tokens and `total_cost_usd` per arm and task, never one total, and flag any run far outside its cell, such as a cold-cache first run.
```

Then do what I should have done before the first verdict, and what I now ask of every delegated task: run the status command and see a number above zero, and check what the output contains, before you believe any result.
