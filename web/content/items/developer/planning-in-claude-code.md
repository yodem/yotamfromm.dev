---
mode: developer
type: article
title: 'Planning in Claude: the approaches, and the trial I am running'
summary: >-
  How people plan before an agent builds: the planning built into Claude Code,
  Superpowers, spec kits, interview skills, five custom methods, and the
  planning I am trying in my /drive skill, with the trial that will judge it.
category: ai-workflow
tags:
  - planning
  - claude-code
  - multi-agent
  - skills
  - experiments
  - software-factory
lang: en
image:
  src: /media/planning-in-claude-code/cover.webp
  alt: >-
    An architectural plan sheet lies flat on a work table, a magnifying glass
    rests over one corner, and a red pencil has circled a gap in one drawn wall
    line
  prompt: >-
    Make one illustration for an article on a personal website.


    THE PIECE

    Title (for your understanding only; do not write it in the image): Planning
    in Claude Code: the approaches, and the trial I am running

    Central idea: Planning is an essential step, maybe the most important one,
    in any agentic work; a good plan is read, questioned and attacked before
    anyone builds from it.

    Show this one concrete image from the text: a large architectural plan sheet
    spread flat on a work table, a magnifying glass resting over one corner of
    it, and beside the magnifier a red pencil that has circled a gap in one of
    the drawn wall lines

    Why this image (the sentence or idea it illustrates): every planning
    approach reads, asks, writes, and sometimes attacks the plan before anyone
    builds it


    STYLE GUIDE (shared by every image on the site)

    ## Family

    One visual family for the whole site: quiet, material, made by hand. Every
    image shows one concrete thing taken from

    the piece's own text (an object, a place, a gesture of materials), never a
    generic "technology" or "spirituality"

    picture. The image carries a fact about its post; it is not decoration.


    ## Medium

    Flat-lit still life in a printmaking register: risograph or linocut texture,
    visible paper grain, two or three ink

    layers with slight misregistration. Matte, no gloss, no 3D render look, no
    photo-realism, no lens effects.


    ## Composition

    - Landscape 16:9 (the site crops to 1600 x 900).

    - One subject, placed off centre, with generous empty paper around it; a
    calm, legible silhouette at small sizes.

    - The right-hand third stays quieter than the left (the page is
    right-to-left and the title sits near it).

    - Seen straight on or from slightly above. Simple shapes, few objects, no
    clutter.


    ## Palette family

    Warm paper grounds and deep, committed inks. Each mode below takes its own
    variant of this family; the variants share

    the paper, the grain and the binding thread gold `#B08A3E`, so the three
    modes read as one site.


    ## Never appears

    - No faces, no people, no figures or silhouettes of people, no hands, no
    body parts.

    - No likeness of Yotam or of any real person.

    - No text of any kind: no letters, words, numbers, Hebrew or Latin script,
    logos, signatures, watermarks, captions,
      readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.
    - No brand marks, no product names, no app icons.

    - No gradients used as glow, no neon, no lens flare, no glossy 3D.


    MODE COLOURS (developer)

    Accents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo
    `#4D4DC4` for lines that branch or connect, like a diff or a flow.

    Never near-black with a lone acid-green glow.

    Colours (flat ink layers on the paper; they set colour only, never extra
    objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.


    SUBJECT RULE: draw only the concrete image above, recognisably. Do not add a
    terminal or screen panel, a gold or

    binding thread, a stitch or seam, circles, discs or abstract shapes unless
    the concrete image itself names them.


    HARD RULES, AGAIN: no text, letters, numbers or script of any kind; no
    people, no faces, no hands, no likeness of

    anyone; landscape 16:9; one concrete subject on quiet paper.
  provider: codex
status: published
publishedAt: '2026-11-18'
source:
  kind: pipeline
  ref: content-runs/planning-in-claude-code
  note: נוצר בצינור התוכן; ממתין לעריכה ולאישור של יותם
comments: false
sample: false
updatedAt: '2026-11-18'
---
Most of us know the moment: the plan looked fine, the agent started building, and halfway through it hit something it could have found before writing a single line. Planning is an essential step, maybe the most important one, in any agentic work or software factory. In this article I break down several approaches to planning before acting, and at the end I present the trial I am running right now. I invite you to take everything I have gathered and build from it a way of planning that fits your needs.

My own version of that moment came with Superpowers. It was fine, but the build kept running into things the plan could have caught, it used a lot of tokens, and it did not go into enough detail or ask me enough pointed questions. I wanted the agent to challenge me before I challenge it.

So I asked other developers how they plan, read the frameworks they named from their source files, and checked every number below against its original source.

Under the names and the branding, every planning approach does four things in some order. It reads the code and the docs. It asks the human what only the human can decide. It writes a plan that a builder with no memory of the conversation can follow. And sometimes it attacks that plan before anyone builds it.

That gives four questions to put to any approach. How does it ask: one question at a time, in rounds, or not at all? Does it read the code before it asks, so it never asks you what the repo already answers? How is the plan checked, and by whom? And how much prompt does it load into the context, since every kilobyte of instructions competes with the conversation?

One more thing before the list. Planning is cheap compared with building. In Anthropic's own long-running harness, the planning stage cost less than a dollar of a run that cost more than a hundred ([Anthropic, Harness design for long-running apps](https://www.anthropic.com/research/harness-design-long-running-apps)). A recent paper on teams of coding agents found that “a lead that delegates only planning to its workers, and then implements and verifies the code itself, matches the reward of a lead that delegates to workers throughout planning, implementation, and verification, at half the cost” ([Scaling Inference-Time Compute with Teams of Coding Agents](https://arxiv.org/abs/2610.17471)). The tokens worth saving are rarely in the plan.

The approaches fall into two groups. The first is what you get by installing something, or by using what Claude Code already ships; nothing in it is built by the person using it. The second is what people build for themselves.

## Built into Claude Code

Claude Code has [plan mode](https://code.claude.com/docs/en/permission-modes) built in. Press Shift+Tab or type `/plan`, and Claude reads files and runs read-only commands but edits nothing until you approve the plan it proposes. The [`opusplan` model setting](https://code.claude.com/docs/en/model-config) uses Opus while you are in plan mode and switches to Sonnet to build. [`/batch`](https://code.claude.com/docs/en/commands) researches a large change, splits it into units, shows you the plan, and only after approval starts one background agent per unit, each in its own worktree.

Anthropic's [best practices for Claude Code](https://code.claude.com/docs/en/best-practices) also describe an interview pattern: Claude questions you with the AskUserQuestion tool about edge cases and tradeoffs, writes a SPEC.md, and a fresh session builds from it. None of this adds a line of prompt.

## Superpowers

[Superpowers](https://github.com/obra/superpowers) is the plugin many people start from. Its brainstorming skill reads the code first and then asks one open question per message; its writing-plans skill turns the result into steps, and a fresh agent checks the plan.

The only public measurement I found is a single trial by one developer who built the same feature twice ([Piacsek, A stab at superpowers](https://dev.to/piacsek/a-stab-at-superpowers-320h)). Both versions worked the first time and took about the same wall time. The light workflow used 587.9k tokens in total; Superpowers used 1.477M. On questions, the author wrote that “my current workflow asked me more questions than superpower's brainstorming skill: 5x1”. One trial is one trial, but it matched what I saw.

## Spec kits and decision records

[GitHub Spec Kit](https://github.com/github/spec-kit) runs a fixed sequence of commands: specify, clarify (up to five questions), plan, tasks and a final cross-check. [OpenSpec](https://github.com/Fission-AI/OpenSpec) is lighter. Each change gets its own folder holding a proposal, the spec changes and a task list, and its stated philosophy is "fluid not rigid" and built for existing codebases. [cc-spex](https://github.com/rhuss/cc-spex) extends Spec Kit and builds on Superpowers. It splits a feature into a spec pull request and an implementation pull request, fires review gates after the spec and after the task list, and generates a REVIEWERS.md so that a teammate can review a spec in about half an hour.

[BMAD](https://github.com/bmad-code-org/BMAD-METHOD) is the heaviest of the group. Role agents (an analyst, a product manager, an architect) write a product requirements document, then an architecture, then stories. One developer who used it for a month reported what that produced: “A 13,397-word PRD. A 19,867-word architecture spine. An epics.md backlog that reached 43,062 words” ([BMAD Ate My Month](https://pataridze.me/bmad-ate-my-month)). And five days in, “an implementation-readiness assessment found one critical omission and three major planning defects”. Volume of documents is not the same as depth.

Two smaller tools change what the plan is made of. The first builds on the architecture decision record (ADR): a short note that captures one decision, with its context (the forces at play), the decision itself, its status, and its consequences. Each decision gets its own record, so a later reader can see why a choice was made ([Michael Nygard, Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions); templates and further reading at [adr.github.io](https://adr.github.io/)). The [WH(Y) template for architecture decision records](https://github.com/cgbarlow/adr) keeps the decision record, which should stay stable once approved, apart from the implementation spec, which keeps changing. The tank skills ([clean-code](https://www.tankpkg.dev/skills/@tank/clean-code), [professional-programmer](https://www.tankpkg.dev/skills/@tank/professional-programmer), [bulletproof](https://www.tankpkg.dev/skills/@tank/bulletproof)) push behaviour before code: bulletproof starts every task from an INTENT.md and a failing scenario, and only then lets the agent read source code.

## Interview skills

This family puts the weight on the questions. [Matt Pocock's grilling skill](https://github.com/mattpocock/skills/blob/main/skills/productivity/grilling/SKILL.md) treats the design as a tree of decisions. Each round asks every decision whose prerequisites are already settled (he calls this the frontier), each with a recommended answer you can accept with a yes. Facts are never asked; a subagent looks them up. His changelog puts the result plainly: the same thirteen questions now land in about three rounds instead of thirteen ([mattpocock/skills changelog](https://github.com/mattpocock/skills/blob/main/CHANGELOG.md)). The skill is about two kilobytes.

The [deep-interview skill in oh-my-claudecode](https://github.com/Yeachan-Heo/oh-my-claudecode/blob/main/skills/deep-interview/SKILL.md) goes the other way by default. Its own text says “Default is ONE question at a time -- never batch multiple questions”. It scores ambiguity every round, stops at a threshold or after twenty rounds, and switches persona as it goes: a contrarian from the fourth round, a simplifier from the sixth, an ontologist from the eighth. It also locks the scope in a round zero. Its frontier mode is “Opt-in mode, absorbed from mattpocock/skills grilling”, so the two skills now borrow from each other.

[Addy Osmani's agent-skills](https://github.com/addyosmani/agent-skills) is a gated pipeline: spec, then plan, then tasks. Its interview states a guess and a confidence level with each question, and its reviewer is told to try to disprove the plan, for three cycles at most.

The second group starts here: methods people built for themselves, sometimes by joining the plugins above, always shaped to their own work. They came from the developers I asked, and I describe them without names.

## Interview until nothing is open

The agent asks one simple question at a time and must raise every uncertainty it has, until no question is open, before it writes a plan. When the problem is open-ended, the agent first lists every idea it can think of, including the wild ones, and the human picks which hypotheses are worth checking. For a hard plan, each chosen hypothesis goes to its own agent, which checks whether that solution would actually work. The human keeps the judgement; the agents do the checking.

## Research first, then grill

This method splits reading from deciding. One subagent researches what current research and strong engineering teams say about the problem; another checks facts against the relevant docs and gathers context from the codebase. Both write markdown files. The main session reads them and grills the human until they agree on the plan.

Through the session it keeps a decision log in ADR form, with every change from the original plan and why, plus what was learned on the way. And it produces a short artifact for humans, with flows and interfaces, aimed at the decisions that need judgement and taste.

## Adversarial rounds

This one is expensive on purpose. One agent researches and writes its results to a shared document; one or more other agents review and grill it, for several rounds. By the account of the person who uses it, it is a guaranteed token pump that catches what a single agent usually misses.

There is support for the core idea: Anthropic found that “Separating the agent doing the work from the agent judging it proves to be a strong lever” ([Anthropic, Harness design for long-running apps](https://www.anthropic.com/research/harness-design-long-running-apps)). Which model reviews matters too. In one controlled study on code, “Claude review raises Codex drafts from 71.6% to 89.7%” ([Cross-Model LLM Code Review](https://arxiv.org/abs/2607.21656)), while “Codex reviewing Claude drafts drops the pass rate from 91.4% to 82.8%” (same study).

## The plan page

Every problem starts as a ticket that states the problem, not the solution. A simple task goes straight to a plan artifact in a fixed format; a feature that is not yet defined gets a whole product session first, sometimes with data analysis or a small experiment.

The page shows the feature as it stands and only the decisions that need the human. Each decision is a card with five fields: today, why it matters, my pick, what we get, and what happens if we skip it, followed by lettered options. Small calls appear as defaults already selected, answers save into the page itself, and a history records each decision with the human's own words. Visual work gets mockups as lettered options.

After approval, a dynamic workflow plans each lane, builds, reviews per topic and runs agentic end-to-end QA, looping until every check has proof.

## Thin skills under an eval

This is less a process than a habit. A team builds its own thin skills and runs a continuous eval of them against a known framework. As models improve, they remove skills or cut them down: a long skill on doing TDD well became one line telling the agent to work test-first. Anthropic reports the same pattern from its side, where a workaround one model needed became dead weight on the next.

Others join existing pieces instead: OpenSpec with grilling skills, Superpowers with Spec Kit (which is what cc-spex packages), or agent-skills as the base of an internal process.

## What I am trying: /drive and its trial

`/drive` is the skill I start every non-trivial goal with. I rebuilt its planning after reading all of the above, and I am not yet sure it is the right approach, so here is only the outline. The whole skill, stage by stage with a real run, is on my [How I work: working modes](/developer/how-i-work/working-modes/) page.

```prompt
/drive <goal>
```

It sizes the work first: a one-sentence change gets no plan, a feature gets the full procedure. That procedure borrows a mechanism from several of the approaches above. It reads before it asks, with every assumption tagged as proven or inferred (from [cc10x](https://github.com/romiluz13/cc10x)). It confirms the scope in one question and challenges its own framing once (from deep-interview). It asks in rounds with a recommended answer and never asks a fact (from grilling). The decisions reach me on a plan page with cards and defaults. Two reviewers with no memory of the conversation attack the plan before I approve it.

Whether this is better than what I had is the open question, so `/drive` runs it as a trial, `DRV-43`, against Superpowers, judged by code rather than by my impression. It records four numbers per run: edits to the plan after approval, serious findings in the first review, the questions I was asked, and the tokens spent up to approval. The native moves need three runs and Superpowers two. Today native has all three of its runs and Superpowers none, so the skill now proposes Superpowers for the next planning runs, and there is no verdict yet.

If I had to compress what to take from all of this: take mechanisms, not a framework; match the depth to the work; read before you ask; ask in rounds; let a stranger attack the plan; and measure before you keep any of it. When `DRV-43` has its verdict, I will write it up here.

After publishing, a reader pointed out something I left out: visual aids. A plan can include a diagram of the proposed change, in terms of the business process and the software architecture, so you review the shape of the change and not only a list of steps. Their own preference is an activity diagram, and they assume other forms work too: a sequence diagram, a component diagram, a before-and-after sketch.

It will not matter for every task. A one-file fix gains nothing from a picture. But when a change touches a flow or crosses components, a diagram shows a missing step or a wrong dependency faster than prose does, and it is the kind of thing a human reviews with their eyes rather than by reading. It is a good idea to try, and I have not yet tested it in `/drive`.
