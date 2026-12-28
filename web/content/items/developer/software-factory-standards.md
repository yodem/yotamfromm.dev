---
mode: developer
type: article
title: The standards are the software factory
summary: >-
  My software factory artifact covers every component and is getting a standards
  layer. The standards have to come from the team: a plan's depth, the
  definition of a bug and a docs layout as examples, and why you start small and
  add one standard per iteration.
category: ai-workflow
image: {"src":"/media/software-factory-standards/cover.webp","alt":"שורת עמדות עבודה קצרה משולחנות עץ פשוטים, ומעל כל עמדה מוצמד כרטיס קטן של שורות ישרות","prompt":"Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): The standards are the software factory\nCentral idea: A software factory is not the pipeline you build; it is the standard written for every station: what a good story, plan, bug and code review are.\nShow this one concrete image from the text: a short assembly line of plain wooden workstations seen from slightly above, with one small card of ruled lines pinned above each station\nWhy this image (the sentence or idea it illustrates): the post opens with an artifact that covers every component of the factory and adds a written standard above each one, filled in by the team\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.","provider":"gemini"}
tags:
  - software-factory
  - workflow
  - planning
  - code-review
  - knowledge-management
lang: en
status: published
publishedAt: '2026-12-17'
source:
  kind: pipeline
  ref: content-runs/software-factory-standards
  note: נוצר בצינור התוכן; ממתין לעריכה ולאישור של יותם
comments: false
sample: false
updatedAt: '2026-12-22'
---
I built [an artifact](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV) (with a companion [Trove book](https://heytrove.ai/marketplace/the-software-factory-for-agents-25-components-summarised-and-w3z03d)) that covers every component of a software factory, and it now has a standards layer: for each component, what a good output of it looks like. Every workcell shows "a read-only standards block with the artifact it produces, its done-when checks and proposed open choices". That layer is the point of this post. A software factory is not the pipeline you build; it is the standards you set for every component in it: what a good story, a good plan, a good bug and a good code review is.

## The standards come from the team

The components are generic. Every team has a story, a plan, a review and a bug, and the artifact can lay them out for anyone. The standards are not generic. What counts as a bug, how deep a plan goes and what a reviewer must check are very personal to each team, and no artifact can decide them for you.

Two teams can share every component and still need different standards. For a team that ships an API to outside customers, a renamed field in a response may be a bug. For a team on an internal tool, the same change may be routine. One team wants a plan to list every route it touches; another, with a small codebase and a short review loop, is fine with the areas. Neither is wrong, and neither can be copied from the other team. Each standard encodes what that team has learned to care about.

So the artifact gives a starting shape, and the team fills it in. A study of context files points the same way: it found that "context files are useful for specifying non-standard coding practices" ([Gloaguen et al., Evaluating AGENTS.md](https://arxiv.org/abs/2602.11988)), the rules that are yours and not everyone's.

Sahar Carmel, co-founder and CTO of Trove (where I keep this research, so weigh that), argues on the Hebrew podcast [Osim Tochna](https://youtu.be/XYH5LHjkPtE) that team leads own the standards, that agents expose how few teams have written any, and that a company in chaos needs a standardization layer first. This post goes further and asks what each standard should contain. It is my paraphrase of rough auto-captions, not a quote.

This came out of my work meetings on the factory. The research behind the artifact splits the factory into 25 components; the artifact is the place to see them all. The same research is also a Trove book with the summaries, decisions and sources for each component, and the standards layer on top: a starting standard for each record the factory produces, with its fields, depth and checks. It is called [The Software Factory for Agents: 25 Components, Summarised and Sourced](https://heytrove.ai/marketplace/the-software-factory-for-agents-25-components-summarised-and-w3z03d). Here are some of its standards, in enough detail to argue with: three at length, then four shorter ones.

## How deep a plan goes

A plan says what a change will do before anyone writes the code. The first question is depth.

On the frontend, does the plan describe the actual components and their structure, or only mark the areas in the code that will change? On the backend, does it name the route with its required and optional parameters, or only say "change this route"?

OpenAI's guide to execution plans gives a direction: "Err on the side of over-explaining user-visible effects and under-specifying incidental implementation details." ([OpenAI cookbook, Codex ExecPlans](https://developers.openai.com/cookbook/articles/codex_exec_plans)). From that, my research proposed a middle depth. It is a proposal built on the sources, not a measured finding.

Too shallow is a plan that says only "Update the orders route to support filtering." The agent then guesses the parameters, the errors and whether existing callers break.

The middle names the route, its required and optional parameters, the response and the errors, and leaves the body of the code out.

Too deep is a plan that pastes the code itself. It goes stale the day the code changes, and the agent copies its mistakes along with it. Where your team draws that line is exactly the kind of decision the standard records.

## The main example: what is a bug

My main example is the definition of a bug. What counts as a bug, and what is expected behaviour that someone did not like? Without a written answer, every agent answers differently.

Open source projects treat "bug" as a claim to check. In Traefik's triage guide, "Maintainers will validate if the problem is a bug by trying to reproduce it." ([Traefik contributors guide](https://github.com/traefik/contributors-guide/blob/master/issue_triage.md)). For agents, a July study found that "both models depend on localization cues and expected behavior" ([Khatib et al., What Makes a Good Bug Report for an AI Agent?](https://arxiv.org/abs/2607.07593)).

The block below was written for this page from those sources. It has not been run anywhere; it is a starting point for your team to change:

```text
A report is a bug when all three are present and a reproduction shows the gap:
  expected   what should have happened, in the user's terms
  actual     what happened instead, with the error or the screen
  where      the route, file or screen, as far as the reporter knows
Missing "expected": send it back as a question, not a bug.
Does not reproduce: label it possible-bug, ask for steps, do not start a fix.
Reproduces but matches the spec: it is a feature request.
```

## A standard that already exists: the docs layout

Some standards are already written. The clearest one I run is the docs layout inside a repository, from OpenAI's [Harness engineering](https://openai.com/index/harness-engineering/) by Ryan Lopopolo: "So instead of treating AGENTS.md as the encyclopedia, we treat it as the table of contents." The knowledge itself sits elsewhere: "The repository’s knowledge base lives in a structured docs/ directory treated as the system of record."

In my own repos the agent's instruction file points to the docs in three lines and does not copy them:

```text
- Read docs/README.md first.
- Read docs/product.md and docs/architecture.md before any plan.
- Add an ADR when a decision changes the architecture.
```

A small script in CI fails when a core doc is missing. More on this in [What goes in the repo, and what goes in the LLM wiki](/developer/blog/repo-docs-vs-llm-wiki/).

## Four more starting standards

The artifact has a block like this for every component. Here are four more, each a starting point from the research behind it. In each case your team's version will differ, and the last line of each says why.

A story is the prompt an agent implements. GitHub's guidance for its coding agent asks an issue to include "Complete acceptance criteria on what a good solution looks like" ([GitHub Docs](https://docs.github.com/en/copilot/how-tos/agents/copilot-coding-agent/best-practices-for-using-copilot-to-work-on-tasks)). So the starting standard asks for a goal, the context to reuse, what is out of scope and acceptance criteria that each name a check.

```text
too shallow: Add input validation to the signup form.
             No files, no cases, no check, so the agent guesses the scope.
too deep:    function names and pseudo-code for the whole change.
             It goes stale and blocks better patterns the agent finds.
```

This is the starting standard; your version will differ because what counts as a check depends on how your team tests. The artifact's full version is [One story file with acceptance criteria](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-pln-03-3).

Intake turns a raw signal, an alert or a user's message, into at most one ticket, a comment on an existing one or a logged refusal. It stops at what, where, how bad and what already exists. GitHub's sample triage workflow shows how strict such rules get: "Never mark an issue duplicate based only on similar words in the title." ([GitHub Agentic Workflows](https://github.github.com/gh-aw/gallery/ai-issue-triage))

```text
too shallow: login is broken, with no link, version or evidence.
too deep:    a ticket that proposes the fix, names files and estimates hours.
             That is the planner's job, not intake's.
```

This is the starting standard; your version will differ because which sources you trust and who may close a duplicate are your team's calls. In the artifact it is [A ticket: problem, idea, direction](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-pln-01-1).

A review, in the artifact's standard, ends in findings that each carry a severity, a file and line and evidence, and in one of three verdicts: blocking, non-blocking or insufficient evidence. It never says approve. Anthropic's Code Review docs draw the same line: "By itself, a review doesn’t approve or block the pull request." ([Claude Code docs](https://code.claude.com/docs/en/code-review))

```text
too shallow: "LGTM", or a list of style nits with no file and line.
too deep:    dozens of comments on old code, naming taste and speculation
             on a small bug fix.
```

This is the starting standard; your version will differ because what blocks a merge depends on how much a mistake costs you. The artifact's version is [The review record on the PR](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-ver-11-2).

A pull request is one self-contained change. Google's guidance puts it as "100 lines is usually a reasonable size for a CL, and 1000 lines is usually too large" ([Google engineering practices](https://google.github.io/eng-practices/review/developer/small-cls.html)). The artifact turns that into a size budget the agent is told about and a script checks, and a change over the budget goes back to planning to be split.

```text
too shallow: a huge PR titled implement feature, body done and tests pass,
             no link to the story.
too deep:    a long form with a rationale per line for a one-line typo fix.
```

This is the starting standard; your version will differ because the right budget depends on your codebase and your reviewers. The artifact's version is [A PR body written from a template](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-shp-12-1).

Verification is a script verdict, not the agent's claim. In Anthropic's harness for long-running agents, the feature list starts with every item at `"passes": false`, and the prompt says "It is unacceptable to remove or edit tests because this could lead to missing or buggy functionality." ([Anthropic engineering](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)) The starting standard adds a verify script that runs outside the agent's session and writes one evidence row per acceptance criterion.

```text
too shallow: the agent writes that all tests pass. The run may be filtered,
             tests may be edited and no end-to-end check ran.
too deep:    mutation testing and a holdout suite on a one-line copy fix.
```

This is the starting standard; your version will differ because how much proof a change needs depends on its risk. The artifact's version is [A verify report, one row per criterion](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-ver-10-1).

## Who reads a standard

Every standard has two readers. The agent needs to know what to do: the routes, the parameters, the fields of a bug. The person who runs the factory needs to see, in plain words, what changed and how it will be checked, because that person notices when the line drifts.

## Twenty standards to open

The artifact has 34 standards in all. The links below are in the order of the factory's path, and each one opens the decision on its Standard tab. They are starting points: a team reads them, argues with them and replaces them with its own. Every one of them names the record a stage leaves behind, so that a person can check the work later instead of trusting the agent's word.

| Standard | What it asks for |
|---|---|
| [The five-line bet before building](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-prd-21-1) | A five-line bet at the top of the ticket, followed by a decision record: bet, park or drop. |
| [A frozen baseline before agents merge](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-fnd-00-4) | A frozen, dated baseline snapshot per repo and window, committed before the first agent-authored change merges. |
| [The root map file agents always read](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-fnd-05-1) | AGENTS.md at the repo root, with CLAUDE.md importing it: a short index into the docs, not the docs. |
| [A ticket: problem, idea, direction](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-pln-01-1) | A ticket with three parts, Problem, Idea and Direction, opened from an intake record and attached to it on the ticket board. |
| [The triage card on every ticket](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-pln-02-1) | A triage card attached to the ticket: size, risk, disposition and labels, and for a bug a reproduction. |
| [One story file with acceptance criteria](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-pln-03-3) | One story file per ticket, kept in the repo next to its plan, with a block of acceptance criteria. |
| [A plan that opens with decisions](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-pln-04-1) | A markdown plan next to the story: decisions first, then steps that each carry a runnable check. |
| [Who ran each stage, and how](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-bld-06-1) | An orchestration record per story, with an owner per stage and the escalations that fired. |
| [Handoff briefs for delegated lanes](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-bld-08-3) | A topology section inside the plan, plus one handoff brief for each delegated lane. |
| [A verify report, one row per criterion](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-ver-10-1) | An evidence file with one row per acceptance criterion: command, exit code, output excerpt, verdict. |
| [The review record on the PR](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-ver-11-2) | The review record attached to the PR: a findings list, a human summary, and one verdict. |
| [Every review finding as data](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-ver-11-4) | One finding record, a single line in a ledger in the repo, so findings can be counted and replayed. |
| [A PR body written from a template](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-shp-12-1) | The pull request body, filled from a template, one per story (or one per step in a stack). |
| [Who or what merged, and why](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-shp-12-3) | The merge-decision record stored with the PR: risk class, checks, reviewer verdict, and who or what merged. |
| [The release record and rollback criteria](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-shp-13-1) | The release record on the PR: release class, gate results, rollback criteria and the verdict after promotion. |
| [Watching a deploy after merge](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-shp-14-1) | The deploy-watch record attached to the story, and on a failure a linked bug with a rollback recommendation. |
| [The run record of every agent run](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-lrn-15-1) | A run record per ticket and run: an event log and a folder of blobs, plus an index of runs, steps and gates. |
| [Every human override is a gap](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-lrn-16-1) | A gap record filed per human override or intervention, kept on the story or PR it happened on. |
| [One learning-loop PR per recurring gap](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-lrn-16-5) | A learning-loop PR that changes exactly one of: a test, lint or hook; a doc; or an agent instruction line. |
| [Promote, hold or revert a model change](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV#std-lrn-20-2) | A change record plus a dated eval report with an explicit decision, promote, hold or revert, for any model, prompt, skill or gate change. |

Read the list in order and you walk the factory from the first idea to the learning loop: the bet, the baseline, the ticket and its plan, the build, the verify and review records, the merge and the release, and the runs and gaps that change the standards themselves. The last group matters most to this post, because it is where a team's own standards get written.

You do not need to adopt all twenty. Open the two or three that match where your agents go wrong today, compare them with what your team already does, and keep your own wording where it differs. A standard that sounds right on the page and does not match how your team works is worse than no standard, because the agents will follow it and the people will stop reading it. So treat each link as a question to answer for your own flow: what record should this stage leave behind, how deep should it go, and who reads it?

## Start small, and add a standard each iteration

You do not need to decide every standard before you start. That would be the line-first mistake again, with documents instead of agents.

Start with something. Run the factory on small things first: a small bug, a short plan, one route. Keep a few standards in mind, the bug and the plan depth above, without writing all of them down on day one.

Small tasks are cheap to check. A person can read the whole output, compare it with what they would have done, and say exactly where it went wrong. On a large task the gaps pile up, and you cannot tell which missing standard caused which mistake.

Then let each run teach you. When the agent's output and a person's answer differ, that gap tells you which standard is missing or wrong. Write that one standard down, or change one line of it, and run again. Each iteration adds a standard, and the factory gets better one component at a time.

The order matters less than the habit. A team might write the bug definition first because bugs arrive every day, then the plan depth once the first plans come back too vague or too long. When a component runs for a few weeks with no gap, its standard is probably good enough for now, and the next task can be a little bigger. This is the plan I am following, not a loop I run end to end yet:

```text
small task -> agent's output vs a person's answer
  same   -> keep going, try a bigger task
  differ -> write or change one standard, run again
```

The feedback loop is what makes this iteration work, so keep watching your standards after you write them. On every run, compare what the agent produced with what the person needed, and when they differ, change the standard and not only the output. A standard that nobody revisits slowly stops matching the work.

Each of the five standards above is meant to be read this way: as a first version that stays short, so that the first gap you find can change one line of it. The shallow and deep pairs help here, because a gap usually shows up as one of the two, an output that said too little or one that went too far.

Small tasks first, one standard per gap. Over time the team's standards fill the layer that the artifact only sketches.

Product and UX get their own post. If you already have a written standard for one component of your own flow, a bug, a story or a review, I would like to see it: [get in touch](/contact/).

How deep should a standard go, and how much control should an agent get? I wrote about the middle between too much and too little in a separate post, through Aristotle and Maimonides: [the middle path in work with agents](/together/posts/factory-middle-path/) (in Hebrew).

Weighing your standards is a habit, and Rabbi Moshe Chaim Luzzatto (the Ramchal) asked for the same habit of a person, with fixed times for it, in [Mesillat Yesharim](https://www.sefaria.org/Mesillat_Yesharim.3.12) (Path of the Just, trans. Rabbi Yosef Sebag):

> "weigh his ways each and every day [...] fix definite times and hours for this weighing"
>
> "מְדַקְדֵּק וְשׁוֹקֵל דְּרָכָיו דְּבַר יוֹם בְּיוֹמוֹ [...] וְיִקְבַּע עִתִּים וְשָׁעוֹת לָזֶה"
