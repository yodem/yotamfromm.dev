Most of us know the moment: the plan looked fine, the agent started building, and halfway through it hit something it could have found before writing a single line. Planning is an essential step, maybe the most important one, in any agentic work or software factory. In this article I break down several approaches to planning before acting, and at the end I present the trial I am running right now. I invite you to take everything I have gathered and build from it a way of planning that fits your needs.

My own version of that moment came with Superpowers. It was fine, but the build kept running into things the plan could have caught, it used a lot of tokens, and it did not go into enough detail or ask me enough pointed questions. I wanted the agent to challenge me before I challenge it.

So I asked other developers how they plan, read the frameworks they named from their source files, and checked every number below against its original source. Here is what I found.

## How to compare planning approaches

Under the names and the branding, every planning approach does four things in some order. It reads the code and the docs. It asks the human what only the human can decide. It writes a plan that a builder with no memory of the conversation can follow. And sometimes it attacks that plan before anyone builds it.

That gives four questions to put to any approach. How does it ask: one question at a time, in rounds, or not at all? Does it read the code before it asks, so it never asks you what the repo already answers? How is the plan checked, and by whom? And how much prompt does it load into the context, since every kilobyte of instructions competes with the conversation?

One more thing before the list. Planning is cheap compared with building. In Anthropic's own long-running harness, the planning stage cost less than a dollar of a run that cost more than a hundred ([Anthropic, Harness design for long-running apps](https://www.anthropic.com/research/harness-design-long-running-apps)). A recent paper on teams of coding agents found that “a lead that delegates only planning to its workers, and then implements and verifies the code itself, matches the reward of a lead that delegates to workers throughout planning, implementation, and verification, at half the cost” ([Scaling Inference-Time Compute with Teams of Coding Agents](https://arxiv.org/abs/2610.17471)). The tokens worth saving are rarely in the plan.

## Existing plugins, used as they are

The first group is what you get by installing something, or by using what Claude Code already ships. Nothing here is built by the person using it.

Claude Code has plan mode built in. Press Shift+Tab or type `/plan`, and Claude reads files and runs read-only commands but edits nothing until you approve the plan it proposes. The `opusplan` model setting uses Opus while you are in plan mode and switches to Sonnet to build. `/batch` researches a large change, splits it into units, shows you the plan, and only after approval starts one background agent per unit, each in its own worktree. Anthropic also describes an interview pattern: Claude questions you with the AskUserQuestion tool about edge cases and tradeoffs, writes a SPEC.md, and a fresh session builds from it. None of this adds a line of prompt.

## Superpowers

Superpowers is the plugin many people start from. Its brainstorming skill reads the code first and then asks one open question per message; its writing-plans skill turns the result into steps, and a fresh agent checks the plan.

The only public measurement I found is a single trial by one developer who built the same feature twice. Both versions worked the first time and took about the same wall time. The light workflow used 587.9k tokens in total; Superpowers used 1.477M (Piacsek, A stab at superpowers). On questions, the author wrote that “my current workflow asked me more questions than superpower's brainstorming skill: 5x1” (Piacsek, A stab at superpowers). One trial is one trial, but it matched what I saw.

## Spec-driven kits

GitHub's Spec Kit runs a fixed sequence of commands: specify, clarify (up to five questions), plan, tasks and a final cross-check. OpenSpec is lighter. Each change gets its own folder holding a proposal, the spec changes and a task list, and its stated philosophy is "fluid not rigid" and built for existing codebases. cc-spex extends Spec Kit and builds on Superpowers. It splits a feature into a spec pull request and an implementation pull request, fires review gates after the spec and after the task list, and generates a REVIEWERS.md so that a teammate can review a spec in about half an hour.

BMAD is the heaviest of the group. Role agents (an analyst, a product manager, an architect) write a product requirements document, then an architecture, then stories. One developer who used it for a month reported what that produced: “A 13,397-word PRD. A 19,867-word architecture spine. An epics.md backlog that reached 43,062 words” (BMAD Ate My Month). And five days in, “an implementation-readiness assessment found one critical omission and three major planning defects” (BMAD Ate My Month). Volume of documents is not the same as depth.

## Interview skills

The second family puts the weight on the questions. Matt Pocock's grilling skill treats the design as a tree of decisions. Each round asks every decision whose prerequisites are already settled (he calls this the frontier), each with a recommended answer you can accept with a yes. Facts are never asked; a subagent looks them up. His changelog puts the result plainly: the same thirteen questions now land in about three rounds instead of thirteen ([mattpocock/skills changelog](https://github.com/mattpocock/skills/blob/main/CHANGELOG.md)). The skill is about two kilobytes.

The deep-interview skill in oh-my-claudecode goes the other way by default. Its own text says “Default is ONE question at a time -- never batch multiple questions” (oh-my-claudecode, deep-interview SKILL.md). It scores ambiguity every round, stops at a threshold or after twenty rounds, and switches persona as it goes: a contrarian from the fourth round, a simplifier from the sixth, an ontologist from the eighth. It also locks the scope in a round zero. Its frontier mode is “Opt-in mode, absorbed from mattpocock/skills grilling” (oh-my-claudecode, deep-interview SKILL.md), so the two skills now borrow from each other.

Addy Osmani's agent-skills is a gated pipeline: spec, then plan, then tasks. Its interview states a guess and a confidence level with each question, and its reviewer is told to try to disprove the plan, for three cycles at most.

## Records and discipline

Two smaller tools change what the plan is made of rather than how it is reached. The WH(Y) template for architecture decision records keeps the decision record, which should stay stable once approved, apart from the implementation spec, which keeps changing. A plan that mixes the two goes stale as soon as the code moves.

The tank skills (clean-code, professional-programmer, bulletproof) push behaviour before code. Bulletproof starts every task from an INTENT.md and a failing scenario, and only then lets the agent read source code. Professional-programmer asks to clarify behaviour, failure modes and rollout risk before implementing.

## Customized ways of work

The second group is what people build for themselves. Some of it combines the plugins above; all of it is shaped to one person's work. These came from the developers I asked, and I describe them without names.

The first method is a strict interview. The agent asks one simple question at a time and must raise every uncertainty it has, until no question is open, before it writes a plan. When the problem is open-ended, the agent first lists every idea it can think of, including the wild ones, and the human picks which hypotheses are worth checking. For a hard plan, each chosen hypothesis goes to its own agent, which checks whether that solution would actually work.

The second method splits reading from deciding. One subagent researches what current research and strong engineering teams say about the problem; another checks facts against the relevant docs and gathers context from the codebase. Both write markdown files. The main session reads them and grills the human until they agree on the plan. Through the session it keeps a decision log in ADR form, with every change from the original plan and why, and it produces a short artifact for humans, with flows and interfaces, aimed at the decisions that need judgement and taste.

The third method is adversarial and expensive on purpose. One agent researches and writes its results to a shared document; one or more other agents review and grill it, for several rounds. By the account of the person who uses it, it is a guaranteed token pump that catches what a single agent usually misses. There is support for the core idea: Anthropic found that “Separating the agent doing the work from the agent judging it proves to be a strong lever” (Anthropic, Harness design for long-running apps). Which model reviews matters too. In one controlled study on code, “Claude review raises Codex drafts from 71.6% to 89.7%” ([Cross-Model LLM Code Review](https://arxiv.org/abs/2607.21656)), while “Codex reviewing Claude drafts drops the pass rate from 91.4% to 82.8%” (same study).

The fourth method turns the plan into a page. Every problem starts as a ticket that states the problem, not the solution. A simple task goes straight to a plan artifact in a fixed format; a feature that is not yet defined gets a whole product session first. The page shows the feature as it stands and only the decisions that need the human. Each decision is a card with five fields: today, why it matters, my pick, what we get, and what happens if we skip it, followed by lettered options. Small calls appear as defaults already selected, answers save into the page itself, and a history records each decision with the human's own words. Visual work gets mockups as lettered options. After approval, a dynamic workflow plans each lane, builds, reviews per topic and runs agentic end-to-end QA, looping until every check has proof.

The fifth method is less a process than a habit. A team builds its own thin skills and runs a continuous eval of them against a known framework. As models improve, they remove skills or cut them down: a long skill on doing TDD well became one line telling the agent to work test-first. Anthropic reports the same pattern from its side, where a workaround one model needed became dead weight on the next.

The rest are combinations: OpenSpec with grilling skills, Superpowers with Spec Kit (which is what cc-spex packages), or agent-skills as the base of an internal process.

## My design: the planning in /drive

`/drive` is the skill I start every non-trivial goal with. It sizes the goal, grounds it in my library, plans, builds through subagents, verifies and reviews. The refactor of its planning came from the complaint at the top of this article, and from reading all of the above.

```prompt
/drive <goal>
```

The first decision is how much planning a goal deserves. `/drive` classifies the work before anything else: a diff that fits in one sentence gets no plan, a bug fix gets a short plan of one to three steps, and a feature, a new system or a refactor gets the full procedure. Depth follows the size of the work, not habit.

The full procedure is six moves, and I took each from somewhere specific. Read: two subagents write a research file and a facts file, every fact the plan relies on becomes a proven assumption with its file and line, and each belief I could not check is tagged inferred and sent to a small agent to prove or drop (the tagging comes from cc10x). Scope: one question that confirms the parts the goal touches and what is out (from deep-interview's round zero). Ask: rounds of every decision that is ready, each with a recommended answer, and no fact ever asked (from grilling). Challenge: once, what is the simplest version and what would make this plan wrong, written as a decision record (from deep-interview's challengers). Write: a short plan in a fixed format that a script lints. Attack: the review below.

This is the Ask move as the skill states it:

```prompt
choices. Each round holds every decision whose prerequisites are settled, each with a recommended answer worded so that "yes"
plain numbered text for a question that needs explaining or in a session with no dialog. A fact itself is never asked of
each round with the count of open decisions. Asking ends when no decision is open and Yotam confirms. Count the
```

The plan has to pass its linter before anyone reviews it:

```bash
python3 <skill dir>/plan-lint.py <plan> [--root <code repo>]
```

Attack runs two reviewers that see only the plan file and the repo, nothing from the conversation. One checks the plan against the code: does each proven assumption say what its file and line say, and would each check fail if its step were not done? The other looks for what is missing: unstated assumptions, a goal no check proves, a step too big for one fresh context. Each reviewer must answer every item with a finding or with "clear, because", and is told that inventing a problem is worse than missing one. I verify each finding against the code before it reaches me.

The decisions reach me the way the fourth method above showed me: on a plan page, as cards with the same five fields, with small calls preselected as defaults. One rule is mine: anything that touches access, data, spend or an irreversible action is always a card and never a default, and a script refuses the page otherwise.

And the session that runs `/drive` plans, briefs and verifies, but writes no product code. Other agents build.

## The trial

I do not yet know whether this is better than what I had. So `/drive` runs it as a trial, `DRV-43`, against Superpowers brainstorming and writing-plans, judged by code rather than by my impression.

It records four numbers per run: edits to the plan after I approved it, critical and high findings in the first review of the built result, the questions I was asked, and the tokens spent up to approval. The native moves need three runs and Superpowers two, and the runs alternate. Today native has all three of its runs and Superpowers none, so the skill now proposes Superpowers for the next planning runs, and there is no verdict yet.

```bash
drive-trial.py line DRV-43
```

## Choosing your own

If I had to compress everything above into what to take, it would be this. Take mechanisms, not a framework. Match the depth of planning to the size of the work. Read before you ask, so the human only answers what the code cannot. Ask in rounds, with a recommended answer, until nothing is open. Let a reviewer with no memory of the conversation attack the plan. And measure before you keep any of it, because a skill that helped one model may get in the way of the next.

Take what fits from this and build a way of planning that fits your work. When `DRV-43` has its verdict, I will write it up here.
