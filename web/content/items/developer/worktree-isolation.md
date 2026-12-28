---
mode: developer
type: post
title: "One agent, one worktree: what I decided and what I built"
summary: "Two of my own Claude Code sessions kept writing the same checkout, where git lets one stage the other's half-finished edits without any error. Since then every writing agent gets its own git worktree; this is how I set it up, what it costs, and how far a convention carries when the evidence is what I observed, not what I measured."
category: ai-workflow
tags: [git, worktree, parallel-agents, guardrails, software-factory, claude-code]
lang: en
status: published
aiAssisted: true
publishedAt: "2026-09-20"
comments: false
sample: false
source: { kind: manual, ref: "Trove WoW cmv2pma4n0kqi0jl9opqfqys7 p26", note: "Personal · Way of Work & AI Practice, p26 (Worktree isolation decision, 2026-09-20): the alert column, two interactive sessions, the 3 choices, git-dir vs git-common-dir, the migration order, 5 acceptance criteria, 3 open questions. The terminal workspace tool is not named on purpose (public safety patterns exclude it). The page itself says the decision is a design, not yet implemented. Claims ledger: plans/r10-claims/worktree-isolation.md." }
image: {"src": "/media/worktree-isolation/cover.webp", "alt": "A main desk holding only a reading lamp and a merge tray, surrounded by three small separate desks, each with its own copy of the same blueprint", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): כל סוכן שכותב מקבל עותק משלו\nCentral idea: Two of my own sessions wrote to the same repository at once; the decision is that the main checkout is for reading and merging, and every writer works in its own worktree.\nShow this one concrete image from the text: a main workbench holding only a reading lamp and a merge tray, and around it three small separate workbenches, each with its own copy of the same blueprint sheet\nWhy this image (the sentence or idea it illustrates): the main copy is a place to read and merge, and every writer works in a worktree of its own\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

My terminal workspace, [herdr](https://herdr.dev), had just gained a new sidebar column: a live alert that lights up when two agents work in the same directory. Within an hour it was firing again and again.

I expected it to catch the agents I hand work to. It didn't. The collisions were between two of my own Claude Code sessions, both writing my notes vault, `~/dev/claude-obsidian`, at the same time.

That day I decided that every agent that writes gets its own git worktree, and that a repo's main checkout is only for reading and merging. I built less of it than I planned.

## What goes wrong when two agents share a checkout

A git worktree is a second checkout of the same repository. It has its own working files and its own index, and shares the history with the main checkout. Two branches can be open at once, in two folders.

Without one, two agents writing the same checkout race each other on the git index, the staging area that `git add` writes to. One stages the other's half-finished edits in its own commit. One rebases onto a tree that moved underneath it while it was thinking.

None of this shows up as an error. You find it later, as a commit that contains someone else's work.

I had always thought of isolation as a rule for delegated agents: the ones a planner session starts in a separate herdr pane and hands a spec to. My own interactive sessions felt like me, not like agents.

## What I already had, and why it wasn't enough

Before deciding anything, I listed what already existed. There were four things, and all four were detection or advice. None of them prevented a collision.

**The start warning.** `herdr-exec.py` is my own script, in my vault repo, that starts, feeds, checks and closes my executor panes. When you start an agent in the planner's own checkout, it prints a warning and the fix. Then it starts the agent anyway.

This is the warning (the script fills in the agent name and path):

```text
WARNING: starting <name> in the planner's own checkout (<planner-checkout>).
         The moment both agents work, `herdr-fleet-audit.py` reports a
         HIGH `shared-cwd` finding — two processes editing one tree.
         Give the executor its own checkout:
```

It then prints the two commands I show under "The commands I use". It is still the only automatic nudge I have.

**The audit rule.** My herdr audit has a rule called `shared-cwd`, rated HIGH, that reports two panes working in one directory. It fires after the fact, and only when I remember to run the audit.

**The sidebar alert.** It is live and always in view. It tells you a collision is happening. It doesn't stop it.

**The prose.** My instructions to Claude said to use a worktree "when isolation matters" and "when the agent may write files". Hedged rules get read as optional, and they were.

In the decision note I wrote: "A convention that is advisory at every chokepoint is not a convention." The same idea is in my global instructions as "Deterministic over LLM": if a step can be a script, a hook or an exit code, it should be one.

## The three choices

I made three choices and wrote down the alternative I rejected for each.

**Scope: every writing pane, mine included.** The collisions were between my interactive sessions, so a rule for delegated executors alone would not have touched them. Read-only work stays exempt: an agent that doesn't write can't collide, and a worktree for an inspection task wastes a checkout.

**Enforcement: create a worktree at start, and block writes as a backstop.** Creating one at start alone misses panes I open by hand. Blocking alone would catch every violation, but only by stopping me mid-edit. So the plan was both.

**Reach: every repo, with the vault's note folders exempt.** If two sessions write notes into `wiki/` at once, git merges them; nothing breaks. My vault's own scheduled jobs also write there from the main checkout. Code folders, including the vault's own `scripts/`, would need a worktree.

## The guard I designed

The design had three parts. A small module would tell a main checkout from a worktree by comparing what `git rev-parse --git-dir` and `git rev-parse --git-common-dir` print: the same path in a main checkout, different paths in a linked worktree.

A new rule in my write hook, `~/.claude/hooks/guard-writes.py`, would refuse an Edit or Write in a main checkout outside the note folders and name the fix. A helper would create the worktree, and `herdr-exec.py start` would call it instead of warning.

Then I saw the harder problem. The rule would block the session designing it, because that session was writing `scripts/` in the vault's main checkout. So I fixed an order: the pure rules and the helper first, then move the live panes into worktrees, and arm the hook last.

I wrote five acceptance criteria for it. One of them: an Edit to `scripts/` in a main checkout is refused and the message names the fix, while the same Edit under `wiki/` succeeds.

## What I actually built

I never built the guard. There is no write-block rule in the hook and no helper, and `herdr-exec.py start` still warns and continues.

What shipped is the convention, written into the places where agents get started. The first is a hard rule in my shared core instructions, `machine-config/CLAUDE.core.md` in my vault, which my `~/.claude/CLAUDE.md` loads. This is the line as it sits in that file's "Hard rules" list:

```text
Worktree by default when `main` is dirty or in use by another session.
```

To use it, paste it into the list of rules your agent must always follow in your own `CLAUDE.md`, the user-level one in `~/.claude/` if you want it in every repo.

The `/drive` skill, which runs my goals from plan to review, says "Two agents never share a worktree." Its fleet mode, where `/drive` runs several worker sessions at once, gives each worker "one herdr tab and worktree", and leaves the worktrees after a session closes, because "the merge is a gate".

The herdr skill tells every executor to start in its own checkout. This is the lifecycle I use for every delegated pane. The script is on my PATH, so the skill calls it by name:

```bash
herdr-exec.py start <name> --kind codex --cwd <worktree>   # named, own checkout
herdr-exec.py send <name> --spec <path>                 # spec file, not prose
herdr-exec.py verify <name>                             # + check the spec's acceptance criteria
herdr-exec.py close <name> --accepted                   # close the pane once accepted
```

- `<name>` is the pane's name.
- `<worktree>` is the checkout you made for it.
- `<path>` is the spec file.
- `--kind` picks the agent the pane runs: `claude` for Claude Code or `codex` for Codex.

`close` never touches the worktree. Removing it is a separate, deliberate step.

`herdr-exec.py` is not published. It lives in my private vault, so these four lines show how I work rather than something you can install. The reusable part is herdr's own `herdr worktree create`, below.

The vault's own instructions changed too. A delegation request now has to say whether the executor may write. For write work the planner uses an isolated worktree, and the only way to skip it is to say `read-only`.

This is the example request from those instructions. It is a sentence I type to the planner session in my vault, not a command line. `<repo>` is the repository to fix.

```prompt
Local, Codex gpt-5.6-luna. Use an isolated worktree and implement the fix in <repo>.
```

The first word says where to run: `local`, `dev server`, or `choose` to let the planner decide. "Codex gpt-5.6-luna" is the executor, `claude` or `codex`, and the model to ask that CLI for. Replace both with your own. The words that matter are "Use an isolated worktree".

## The commands I use

When I start an executor by hand, I make its worktree first. With herdr, these are the two commands the warning prints:

```bash
herdr worktree create --cwd "$PWD" --branch <name> \
    --base <ref> --label <text>
scripts/herdr-exec.py start <name> --cwd <new-checkout>
```

- `<name>` is the new branch, and the agent's name, for example `wiki-exec`.
- `<ref>` is the branch to start from, such as `main`.
- `<text>` is a label for the herdr sidebar.
- `<new-checkout>` is the path of the new worktree.

The second line is the same script as above, called by its path from the vault's top folder, which is how the warning prints it. With any other agent, `cd` into the new worktree and start the agent there.

To find the new path, I list the repo's worktrees with `herdr worktree list`. It prints JSON, with a `branch`, a `path` and `is_linked_worktree` for each one; the new worktree is the linked entry with your branch. By default herdr puts worktrees under `~/.herdr/worktrees`, and my herdr config leaves it at the default.

You don't need herdr. The only `git worktree add` in my own scripts is the detached form my trial runner uses, shown in the next section. Plain git can also give an ordinary writing session its own branch and worktree, but I have no script or prompt of my own for that form, so I show no command for it here.

I remove worktrees by hand. Nothing in my setup does it after a merge.

## Where I use worktrees most strictly

The strictest use is a script, not a pane. My trial runner, the one behind my hidden-tests trial, gives every run its own detached worktree at a pinned base commit. Detached means it sits at that exact commit with no branch checked out, so nothing the run does can move a branch. In the script, `$REPO` is the repository, `$WT` the new worktree's path and `$BASE` the commit:

```bash
git -C "$REPO" worktree add --quiet --detach "$WT" "$BASE"
```

It then checks that the worktree really is at the base commit, and stops the run if it isn't, before it installs anything:

```bash
[[ "$(git -C "$WT" rev-parse HEAD)" == "$(git -C "$REPO" rev-parse "$BASE^{commit}")" ]] || die "worktree is not at $BASE"
```

Every trial prompt ends with the same instruction to the model, so the agent knows the worktree is its whole world:

```prompt
Read and write only inside this worktree (your current directory); do not look anywhere else on disk.
```

When the run ends, a cleanup trap removes the worktree and prunes git's record of it, even if the run failed:

```bash
git -C "$REPO" worktree remove --force "$WT" >/dev/null 2>&1 || true
git -C "$REPO" worktree prune >/dev/null 2>&1 || true
```

Each run starts from the same tree, nothing one run writes reaches the next, and the hidden tests live in a folder that never enters the worktree at all.

## What the checks show

The one check that gates anything is the trial runner's base-commit test. It runs on every trial, before any setup, and a run that fails it never reaches the model.

For the practice itself I have observation, not measurement. I have no record of how many collisions there were, and none of what was lost.

What I can show is the test the guard was meant to use. I ran these two commands at the top folder of this site's main checkout, and again in one of its worktrees:

```bash
git rev-parse --git-dir
git rev-parse --git-common-dir
```

In the main checkout both printed `.git`. In the worktree they differed (paths shortened):

```text
~/dev/yotam-site/.git/worktrees/<worktree-name>
~/dev/yotam-site/.git
```

The same day, `git worktree list` in that repo showed 6 linked worktrees besides the main checkout: one for this rewrite's content, four holding design variants I was comparing, and one for the home page's hero section. Each piece of parallel work had its own folder.

## What it costs, and whether I still use it

A worktree is a full extra checkout. A project with dependencies needs them installed in each one: my trial runner runs `npm ci` and the build in every worktree it makes.

Worktrees also pile up. I left cleanup after a merge as an open question in the decision, and it is still open. Fleet mode leaves worktrees on purpose, so I can inspect a worker's tree before I merge it.

When I do clean up, the merge is a manual step, and the removal is the same `worktree remove --force` and `worktree prune` pair the trial trap runs.

The split I chose for the vault has a cost of its own: working on the vault's tooling needs a worktree, while writing notes does not. I wrote that it was "worth revisiting if it proves annoying". I haven't revisited it.

I still use the practice. Where my skills start agents, the convention holds without my thinking about it. For a pane I open by hand, the audit and the alert are what catch me when I forget.

## Back to that hour

The alert fired on two sessions of mine, both in the vault's main checkout. It showed in an hour what my prose rules never had, and a rule scoped to delegated agents would have missed every collision I actually had.

You don't need herdr to see the same thing. In a repo where more than one session writes, run `git worktree list`. If it shows only the main checkout, every one of those sessions is writing the same tree.

To check a single session, go to the top folder of its checkout and run the two `git rev-parse` commands above. The same path means a main checkout. Different paths mean a linked worktree. From a subfolder, git may print one of the two as a relative path, so start from the top.

Look first at the sessions you think of as yourself; mine were the ones colliding. Give each writing session its own worktree, and give every scripted run a detached one with a cleanup trap.

My start warning still prints and still lets the agent in. If yours does the same, turning it into a block is the step I'd take first.
