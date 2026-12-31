I was driving a build on the dev server from a Claude Code session on my Mac. I sent the next task to a pane, a terminal window that holds one agent (I ran them in herdr then), and my pane script came back with "done".

It was not done. The Claude Code agent in that pane was sitting on a permission prompt, waiting for a key. The same reply carried a warning my own script had printed, `evidence: INSUFFICIENT`, and I had read straight past it.

Since then I don't accept a pane's "done" until I have read the diff and the tests myself. This page is the setup around that moment. A harness is the agent program I type into (Claude Code; before 1 December 2026 also Codex). I lead with one, hand steps to subagents and other coding agents, watch them in terminals managed by hc, and send heavy work to a dev server.

## Why the work left the laptop

My Mac is a MacBook Air with 8 cores and 16 GB of memory, no CUDA and no fan, so a long job slows as it heats up. When I close the lid, its terminal jobs stop.

The dev server is an always-on Linux box. When I measured it, it had 12 cores, 14 GB of RAM, a GTX 1660 Ti with 6 GB of video memory and 937 GB of disk. It already ran my GPU jobs.

So I wrote one routing rule: model inference, databases, pipeline re-runs, background services and large files go to the dev server. In my notes: "The Mac handles interactive dev work; the dev server handles anything resource-intensive or persistent."

The first reason I wrote down, "only ~12 GB free on the Mac", was wrong. It had about 89 GB free; the figure came from an old note. The rule stayed, resting now on what I measured.

## Two harnesses, and what each one does

Claude Code is the lead: it plans, talks to me and decides what to hand off. Codex came later, after I read up on running the two side by side and bought the $20 ChatGPT plan that includes Codex.

Two pieces of data decided it. The first was external research I logged: over 462 review rounds in 7.5 weeks, Codex blocked 43% of the diffs Claude had written.

Claude reviewing Claude-family code blocked 0%, over only 13 reviews: a hint, not proof, that a same-family reviewer mostly agrees with the writer.

The second was quota. On my heaviest workflows, writing the code spent about 700,000 tokens per run, so handing it to Codex moved the biggest cost to a second subscription.

Someone else measured the review result. I never measured whether Codex writes better code; I made the execution choice for quota.

Update: on 1 December 2026 I made executors Claude only, and about a week later I took that back. Today Claude Code leads and Opus plans; on my personal account Codex, Antigravity or Claude builds and Cursor only reviews, and on my work account Claude builds and Codex reviews. What follows is the setup as it stood before 1 December, kept because the reasoning still applies.

Before that day the split was in my config, and it had more than two engines. Claude Code led, and Opus planned. A step that wrote files went through `exec-run`, which picked an executor from a roster in one config file: Cursor with a Grok model, Antigravity with Gemini, Codex (`gpt-6-luna`), or Claude (Sonnet, and Opus for the largest steps). Claude Haiku did mechanical edits and checked single assumptions. Review came from the other family: Codex (`gpt-6.1-sol`) reviewed what Claude wrote, and Claude Opus reviewed what Codex wrote. Use your own model ids; what matters is that the reviewer comes from the other family.

Quota was a real limit. Antigravity had a weekly quota and Codex billed my personal OpenAI credits, so `exec-run` could drop an engine for one call. In the week of 6 November, Codex or Antigravity ran out in several review rounds.

Before 1 December Codex came from npm (the `@openai/codex` package) on both machines. I did not keep my install or sign-in lines, so follow OpenAI's Codex CLI docs, then confirm it runs. My nightly sync script checks and updates it with:

```bash
codex --version
codex update
```

herdr needs to know a pane holds Codex, so I installed its integration:

```bash
herdr integration install codex
herdr integration status
```

Codex had to follow Claude Code's rules. This excerpt of my real `~/.codex/config.toml` is what a private merge script writes; Codex writes its own entries there too:

```toml
model = "gpt-6-luna"
approval_policy = "never"
sandbox_mode = "workspace-write"

[sandbox_workspace_write]
network_access = true

[features]
hooks = true
```

`approval_policy = "never"` means Codex does not stop to ask. For a while the guard was a hook instead: `guard-writes.py` ran as a PreToolUse hook in both harnesses, a hook that runs before every tool call and can refuse it, and blocked edits to protected files. I retired it on 3 November 2026, in the overnight build that moved my hooks and scripts out of my old notes vault into one shared skills repo, and my Codex hooks file no longer registers it. Narrower guards have since come back in Claude Code: one asks before an edit to a settings file, and one refuses a write from my personal account into my work repos.

Two more hooks enforce something. On the Mac, a PreToolUse hook refuses any Workflow script that does not cap its agents at 60 or fewer; my many-agent workflows run on the personal account on the dev server. A TaskCompleted hook runs a task's checks and refuses to complete it if one fails. One trap cost me a run: `codex exec` silently skips untrusted hooks, so after a hooks change I re-trust them in Codex with `/hooks`. Only one hook is left in Codex now, the one that reports state to herdr.

## The review from the other side

The review data became one skill, `code-review-x`: it reviews the current diff with whichever harness did not write it, or with another family when I ask. Every non-trivial diff gets one before I call it done. In a session I run:

```prompt
/code-review-x
```

The skill is in my private config repo. Its script, `run.sh`, picks writer and reviewer here, copied as it stands with the `--reviewer` and JSON-output branches removed. The `elif` continues an `if` on the `--reviewer` override:

```bash
if [[ -n "$WRITER" ]]; then
  case "$WRITER" in
    codex|claude|cursor|agy) ;;
    *) printf 'code-review-x: --writer must be codex, claude, cursor or agy\n' >&2; exit 2 ;;
  esac
else
  if [[ -n "${CODEX_THREAD_ID:-}" ]]; then
    WRITER=codex
  else
    WRITER=claude
  fi
fi

elif [[ "$WRITER" == codex ]]; then
  REVIEWER_FAMILY=claude
  REVIEWER_MODEL="claude-opus-5-5"
  REVIEWER_MODEL_FAMILY=anthropic
  REVIEWER_ARGV=(claude -p --model "$REVIEWER_MODEL")
else
  REVIEWER_FAMILY=codex
  REVIEWER_MODEL="gpt-6.1-sol"
  REVIEWER_MODEL_FAMILY=openai
  REVIEWER_ARGV=(codex exec -m "$REVIEWER_MODEL" --sandbox read-only)
fi
```

The writer is picked in code: a `--writer` flag first, then the `CODEX_THREAD_ID` variable that Codex sets, otherwise Claude. Each branch ends with its reviewer command, and a reviewer from the writer's own family is refused.

The flags, copied from `run.sh`'s usage string in its source:

```text
Usage: %s [--writer codex|claude|cursor|agy] [--writer-model <m>] [--reviewer claude|codex|cursor|agy:<model>] [--base <ref>] [--briefing <file>] [--dry-run] [--json] [--prefetch-only] [--reset-rounds] [-- <pathspec>...]
```

The three that matter: `--writer` overrides the detection, `--reviewer` picks the reviewer's engine and model when the usual one is out of quota, and `--base` reviews everything since the branch left that git ref. With `--json` the script counts review rounds per diff. From round 2, a new CRITICAL or HIGH finding gives the verdict `REDESIGN` and exit code 3, and `--reset-rounds` clears the count when a re-plan starts a fresh diff.

The rules come from a private book in Trove, the library my agents read; use your own rules file. The read-only Codex sandbox has no network, so the script fetches the rules into the prompt first, and stops if that fails.

Each finding has to come back in one shape, with the rule it breaks cited by chapter and page:

```text
{file:line, severity, rule "Ch.N (p.N)", fix}
```

A finding about a library or API is kept only if it cites official docs, Context7 (current library docs for agents) or a Trove page.

## Panes that survive a closed lid

Since 14 December 2026 I open and manage every session and agent terminal with `hc`, on either machine; the herdr setup below is the one I ran before that.

Before herdr I used cmux, a tmux-style terminal manager with a GUI. It kept a Claude Code process running but could not tell me whether the agent was working, waiting or stuck.

herdr is a terminal multiplexer for coding agents. It knows which agent is in a pane, its transcript and whether it is working, idle, blocked or done. Before building on it I read what heavy users do: most review by hand, without chaining agents in code.

My herdr is a direct install, not the Homebrew formula. This is the installer line from my setup plan, for the dev server; I have no record of the line I used on the Mac.

```bash
curl -fsSL https://herdr.dev/install.sh | sh
```

On the dev server herdr runs as a systemd user unit, `herdr-server.service`, with lingering enabled. A second unit, `herdr-monitor.service`, exists but is disabled. Lingering keeps a user's services running with nobody logged in; the systemd documentation for loginctl shows how to turn it on.

I never recorded the unit file's text for this page, so write your own from the systemd user-unit documentation. One piece I do have, because one night needed it. On 16 November 2026 several heavy jobs ran at once, the kernel killed one `chrome-headless` process inside the herdr unit, and systemd's default `OOMPolicy=stop` then stopped the whole unit and every pane with it. A drop-in file, `herdr-server.service.d/oom.conf` beside the unit, keeps the server and the other panes alive:

```ini
[Service]
OOMPolicy=continue
```

The Mac drives that server over SSH, so `ssh` to the server must already work with a key. `<name>` is a session name you choose, and `<ssh-target>` is whatever `ssh` already reaches:

```bash
herdr
herdr --session <name>
herdr session attach <name>
herdr --remote <ssh-target> [--session <name>]
```

The last makes the laptop a thin client to the server's herdr, so herdr must be installed on the Mac too. Detaching or closing the lid stops nothing.

The two machines' herdr configs had drifted apart: the Mac had 4 lines, and the server's long file was herdr's commented template with 3 active settings.

The one that matters is `resume_agents_on_restore = true`. It brings agent panes back into their conversations after a restart.

It has a condition. herdr keeps the layout and a reference to each agent's session, never the processes, and the references exist only for agents whose herdr integration is installed. After the out-of-memory night above, only the tab layout came back, because I had never installed the Claude integration on the server. I then installed it there with `herdr integration install claude`, and now I check `herdr integration status` on every host.

herdr also does not expand `~` in a path. A status script set with `~` exited 127, and my tab bar went blank with no error.

Now my sync script renders one template on both machines and runs these checks:

```bash
herdr --version
herdr status server
herdr config check
```

## Driving an agent in a pane

An agent can control other panes only from inside herdr. My `herdr` skill makes it check that, then load the CLI's current instructions instead of syntax it remembers:

```bash
test "${HERDR_ENV:-}" = 1
herdr --skill
```

herdr's own skill gives the raw pattern, which you can use with nothing of mine installed: five calls to split a pane, start an agent, prompt it, wait and read. The prompt is herdr's example, not one I wrote:

```bash
herdr pane split --current --direction right --cwd "$PWD" --no-focus
herdr agent start reviewer --kind codex --pane <returned-pane-id>
herdr agent prompt reviewer "Review the current diff and report only actionable findings." --wait --timeout 120000
```

`<returned-pane-id>` is the id that `pane split` prints in its JSON. To see what the agent did, read its state and its recent screen:

```bash
herdr agent get reviewer
herdr agent read reviewer --source recent-unwrapped --lines 120
```

Any of these waits can return on a pane that only looks finished. herdr marks a pane `blocked` only when it recognises the approval screen. A prompt it does not recognise falls back to `idle`, and `--wait` returns as if the agent were done.

So I wrapped the five calls in `herdr-exec.py`, the script from the opening, a bridge between the planning session and the executor. Its header, copied as written except for one cross-reference to my rules book, which I removed, and one dash, which I turned into a comma:

```text
Exit codes:
  0  settled at idle/done on adequate evidence (NOT a completion claim)
  1  settled, but the state is not trustworthy
  2  usage error
  3  no verdict was reached: herdr unreachable or errored, a herdr call
     exceeded its subprocess timeout, or the agent never settled, still
     working when the budget ran out, or blocked on a prompt. None of these
     may be misread as success.
```

The `INSUFFICIENT` in that first reply came from this check. The header adds that 0 "does **not** mean the task is done."

`herdr-exec.py` is private and not for download. Your equivalent is the five raw calls above, plus reading the pane, the diff and the tests by hand.

Every executor pane went through this lifecycle, from my skill file (the same script now starts hc terminals). `<name>` is the agent, `<worktree>` its checkout and `<path>` the task's spec file:

```bash
herdr-exec.py start <name> --kind codex --cwd <worktree>   # named, own checkout
herdr-exec.py send <name> --spec <path>                 # spec file, not prose
herdr-exec.py verify <name>                             # + check the spec's acceptance criteria
herdr-exec.py close <name> --accepted                   # close the pane once accepted
```

The spec file is the handoff. My rule: "Panes get a spec file path plus 2-5 checkable acceptance criteria, never pasted prose."

Each pane gets its own git worktree, a second checkout of the same repo, so two agents never edit the same files.

## Running panes on the dev server

The script takes `--host dev-server` before the subcommand, as in `herdr-exec.py --host dev-server start`, and the pane opens on the server.

The hosts live in `~/.config/herdr-exec.toml` on the Mac. In the example file, `user@dev-server` stands for your `ssh` target and `repo_root` for the folder on the server that holds your repos:

```toml
[hosts.dev-server]
ssh = "user@dev-server"
repo_root = "/path/to/dev"
```

The script copies the spec file under `repo_root` with `scp` before prompting the remote agent, so that path must be real.

Then the default flipped: "Panes run on the dev server by default; keep a pane on the Mac only when the task needs the Mac." It had a later exception for long unattended work, two sections down, which I have since dropped.

Under herdr there was a ceiling: each machine ran its own server, and an agent could not drive agents on another one. hc lifts it: `hc run --on` starts a terminal on the other machine.

## Why long work left the panes

My first rule for choosing a lane: over about 10 minutes or unattended, a pane; several independent workers or an adversarial check, a workflow; neither, inline.

At the time, my cheap executor was Pi, a third agent harness, with OpenRouter models. Pi had real lifecycle hooks, so a Pi pane reported its own state to herdr.

Claude Code and Codex do not. herdr calls their integrations "session-identity only": it infers their state from the screen, where an unrecognised prompt reads as `idle`.

When I retired Pi, the pane rule was replaced: unattended executor work, or anything over 10 minutes, ran headless with `codex exec`, and panes were for attended work. That did not last. On 12 November the rule became `exec-run --host dev-server`, and on 17 November it became: unattended or over 10 minutes runs in a herdr pane on the dev server, with Codex or Claude there, and `exec-run` handled the handoffs on the Mac. Today those terminals are hc terminals, and Codex, Antigravity or Claude may run in them. The `codex-exec` wrapper my old rule named is gone from my rules, and the one `codex exec` line on this page is the old reviewer's, in `run.sh` above.

`exec-run` is the one command per handoff, on either machine. Its usage, copied from my skill's reference file, with its placeholders. It is private, like `herdr-exec.py`:

```bash
exec-run --name <step-name> --cwd <worktree> --spec <spec.md> --kind <code|refactor|test|debug|docs|review|research> \
  (--size <xs|s|m|l|xl> | --paths <files...>) --check '<cmd>' [--check '<cmd>' ...] \
  [--timeout <ms>] [--exclude <engine id> ...] [--trust] [--dry-run]
```

Given no role, one call runs one engine and never falls back by itself. It asks `exec-pick` for the engine, starts it in an hc terminal, sends the spec, runs every `--check` in the worktree and closes the pane. A lock on the worktree allows one writer at a time. `exec-run` runs on the host it is on: asked for a remote one it exits 4 and the step goes to a subagent, so from the Mac I reach the server with `herdr-exec.py --host dev-server`.

## Moving work between the machines

The dev server cannot ssh back to the Mac, so unpushed commits travel one way. I did not keep the exact command lines. The steps, in order: `git bundle` on the Mac to pack the commits into one file, `scp` to copy that file to the server, and `git fetch` from the file on the server.

Written for the page, not run: take the exact forms from the git manual pages for `git bundle` and `git fetch` instead of guessing flags.

To start a goal in a pane, I use the command I would type myself. `/drive` is my skill that takes one goal through sizing, a plan, the build, checks and a review. `<goal>` is one sentence:

```prompt
/drive <goal>
```

Under herdr, to start a goal in a pane that was already open, I sent the line in from outside; today `hc keys` types it. These two lines are quoted from herdr's help, which writes placeholders in capitals: `<PANE_ID>` is the pane, `<TEXT>` the `/drive` line, and the `<KEY>` is `Enter`:

```bash
herdr pane send-text <PANE_ID> <TEXT>
herdr pane send-keys <PANE_ID> <KEY>...
```

My first attempt sent two Escapes first, which swallowed the text. In a new folder, Claude Code asks whether to trust it, and my Enter picked "No, exit". Now I run `claude` once in each new checkout first.

## How I checked it, and what it caught

When I reviewed the setup early on, the review found that the wrapper had 219 tests and zero real tasks completed.

Four later executor diffs passed their tests, and a Sonnet review still rejected them. The first let a patch that moves a file slip past the write guard, which I have since retired. The second corrupted the TOML in the Codex config merger.

The third was a sync script that ignored its dry-run flag and wrote a link to its own page into Trove. The fourth was a Codex reviewer running without the Trove rules in its prompt.

Since then a high-risk executor diff also gets my own read, on top of the cross-harness review.

In that earlier setup I tested the guard on both machines: a Codex patch to a protected `settings.json` was blocked, and a control write went through. The 629 tests in my config repo passed after the merge.

Fixing one finding at a time also has a limit. Two pull requests went 7 and 10 rounds with the Codex reviewer: the code parsed free text, and each round found a new bypass. What ended it was defining exactly which inputs the parser accepts, refusing the rest, and testing every bypass found.

Then there were the false finishes: the "done" at the top of this page, and a pane that sat idle while a subagent inside it had hung. The heavy users I read before starting reviewed by hand; these showed why.

To look at a pane yourself, herdr's own skill gives these. The last waits until the agent is stuck on a prompt:

```bash
herdr agent get reviewer
herdr agent read reviewer --source recent-unwrapped --lines 120
herdr agent wait reviewer --until blocked --timeout 120000
```

## What I still use, and how to set up yours

I use this every day: the Mac for interactive work, the dev server for heavy or long work, hc terminals for agents I watch, and Claude Code to lead, with Codex, Antigravity or Claude building and another model family reviewing.

I removed what cost more than it returned. Pi and OpenRouter are gone, and so is the write guard. Two fleet-monitor scripts are disabled: their 10-minute check was too slow for someone answering live, and a cross-harness review of the ~300-line monitor found 12 high-severity problems over 4 rounds. I stopped at my limit on review-and-fix rounds with 2 still open.

A bigger test agreed: plain Opus fixed 4 bugs in 7 minutes for $2.46, while my orchestration command `/work` took 149 minutes and $14.88. I retired `/work` for `/drive`.

What you can copy today: the herdr install, session and remote commands, the raw pane calls and checks, and, from the setup I used before 1 December 2026, the Codex config excerpt and the `codex exec` reviewer line. My wrapper and skills stay private.

If you want the same shape, these are the steps:

**Measure the laptop.** Write down what it cannot do, with numbers, and send that work to a machine that stays on.

**Install a terminal manager on both machines.** With herdr, as I did at first, keep the server's herdr running through a user unit you write, with lingering on and `OOMPolicy=continue`, and attach from the laptop with `herdr --remote <ssh-target>`.

**Add a second harness** and install its herdr integration, then check `herdr integration status`.

**Hand work over as a spec file** with 2 to 5 checks, one worktree per pane; send long unattended work to a pane on the server.

**Review each diff with the other family**, and refuse a review that runs without your rules in its prompt.

And go back to that "done". A quiet pane means the screen stopped changing, nothing more. Before you accept the work, read the pane, the diff and the tests against the checks you wrote.
