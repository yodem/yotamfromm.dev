---
mode: developer
type: article
title: 'Beyond the core: what to add to a software factory, and what I would skip'
summary: >-
  Once the core of a software factory works, add a part only when something
  hurts: six signals and the part that answers each one, then the popular parts
  I would skip or postpone and what would change my mind.
category: ai-workflow
tags:
  - workflow
  - software-factory
  - multi-agent
  - orchestration
  - automation
lang: en
status: published
publishedAt: '2026-11-26'
image:
  src: /media/software-factory-beyond-the-core/cover.webp
  alt: >-
    מכונה קטנה ועובדת במרכז שולחן עבודה, תוספות אופציונליות מסודרות לצידה,
    וגאדג'טים מיותרים דחוקים לארגז בקצה השולחן
  prompt: >-
    Make one illustration for an article on a personal website.


    THE PIECE

    Title (for your understanding only; do not write it in the image): Beyond
    the core: the software factory parts to add later, and the ones I would skip

    Central idea: Once the core works, some components are worth adding and some
    that people use can be skipped or postponed.

    Show this one concrete image from the text: a workbench with a small working
    machine in the middle, a few optional attachments laid neatly beside it, and
    a pile of extra gadgets pushed aside into a crate at the edge of the bench

    Why this image (the sentence or idea it illustrates): the post sorts the
    parts around the core into those to add later and those to skip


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
source:
  kind: pipeline
  ref: content-runs/software-factory-beyond-the-core
  note: נוצר בצינור התוכן; ממתין לעריכה ולאישור של יותם
comments: false
sample: false
updatedAt: '2026-12-25'
---
The line works. A ticket goes in, a plan comes out, an agent builds it, checks run, and a change ships. Then the list of things you could add gets long very quickly: a retro agent, a second reviewer, a memory server, a knowledge graph, a swarm. Each one has a good demo, and each one is something you will have to maintain. How do you know which to add?

Beyond the core components of a software factory there are additional components worth adding once the core works, and there are components that people do use but that I think are not really necessary. For each one I lay out the different approaches and the options you have, and then say what I recommend.

[The core post](/developer/blog/software-factory-core-components/) went through the decisions every team makes, from where agents run to the baseline, and [the standards post](/developer/blog/software-factory-standards/) asked what a good output of each one looks like. I skip what they cover. What follows is what comes after, drawn from the articles, papers and talks I have collected on this, and I say where a number is a company describing itself.

## Add a part when something hurts

The research gives no fixed order that fits everyone. What it does give is signals. Each part below answers one problem, and if you do not have the problem yet, the part is only more to look after.

```text
 the core line, running
          |
   what hurts now?
          |
 same correction twice
   -> learning loop
 changes wait for review
   -> risk tiers
 nobody is watching a run
   -> hard limits
 a model or skill changed
   -> evals
 bugs show up only live
   -> release watch
 agents have nothing to do
   -> product bets
          |
 try it, measure, keep or drop
```

*Start from the problem, not from the part. Every addition ends in a decision to keep it or drop it.*

The last line matters most, because we judge our own speed badly. In [METR's randomized trial](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/), experienced open-source developers took 19% longer with AI tools and still believed the tools had sped them up by 20%. It is one small study of early-2025 tools, and METR itself calls [its later follow-up data](https://metr.org/blog/2026-02-24-uplift-update/) an unreliable signal. What I take from it is the gap between feeling and measuring.

So I would treat every addition as a trial. Before it starts, write down the number that should move, by how much, and the date you will look. If the number did not move, remove the part.

## The same correction, twice: a learning loop

You tell an agent to use the shared date helper. Next week another session writes its own. The sessions start cold, so you become the memory.

One option is to push the lesson into the repo. OpenAI's team turns review comments and bugs into documentation or tooling, and writes that ["when documentation falls short, we promote the rule into code"](https://openai.com/index/harness-engineering/).

Another is to wait for a pattern: Boris Cherny, who created Claude Code, used to log his review comments in a spreadsheet and [write a lint rule once one came up three or four times](https://newsletter.pragmaticengineer.com/p/building-claude-code-with-boris-cherny). A third is a retro agent that reads the finished run and proposes changes, which the hosts of [Sochnei Habinah](https://www.youtube.com/watch?v=cb3McELKZfI) describe as running after a person approves the pull request.

Does it work? Entelligence, which sells such a loop, compared sessions with and without the learned rules, and [the first group drew 53% fewer substantive review comments](https://entelligence.ai/research/self-improving-coding-agents). That is a vendor's number from one rollout. The detail I trust more is the failure they published: a style rule learned from nits "prevented almost nothing, and it was retired".

There is a cost on the other side too. A study of context files found that they tend to [lower task success while raising inference cost by over 20%](https://arxiv.org/html/2602.11988v1), and the files a model wrote did worse than the ones developers wrote. A loop that only adds lines to the instruction file can make the agent worse.

I recommend a loop that proposes and never applies. A correction becomes a rule the second time it happens. It goes to the lowest place that can hold it: a type or a lint, then a hook, then a test, and prose only when nothing else fits. Then run the original case again, and delete rules that stop earning their place.

## Changes wait for review: risk tiers

When building gets cheap, reading does not. A Harvard working paper on 655 firms found that after coding agents arrived, [the time from review submission to merge grew by 56.1%](https://fion.ac/jellyfish.pdf), although most of those firms already had AI review tools.

One answer is to let some changes through without a person. Zalando rates each pull request low, medium or high risk, and [33% are low risk and approved by a bot](https://engineering.zalando.com/posts/2026/08/agentic-engineering-at-zalando-a-snapshot.html), using rules built from its own production incidents. Intercom says [over 19% are approved with no human reviewer](https://www.intercom.com/blog/ai-is-approving-our-pull-requests-heres-how-we-made-it-safe), and that the person who ships the code stays accountable for it.

The other answer is to keep the person and make the reading cheaper. Over 1,300 Stripe pull requests a week are written entirely by its agents, and they are all [human-reviewed](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2). Cloudflare varies the depth instead: small changes get a light AI review, and [anything touching auth or crypto gets the full one](https://blog.cloudflare.com/ai-code-review/) whatever its size.

I recommend starting from Cloudflare's side. Write a map from paths to risk, in code, and let it only raise the level of review. Secrets, auth, migrations and billing always go to a person. So do the agent's own instruction files, because they shape every later change.

Then open one class, such as documentation, and let it earn unattended merge with a clean record. One revert closes it again. The companies above describe themselves and mostly do not publish what slipped through, so take the idea from them and not the percentage.

## Nobody is watching the run: hard limits

A permission prompt protects you only while you are there to answer it. Once a run is unattended, a sentence in the instructions is a request, not a control.

Simon Willison named the combination to avoid [the lethal trifecta](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/): private data, untrusted content and a way to communicate outside, all in one agent. A ticket from a stranger is untrusted content. So is a web page the agent reads.

The options stack. Hooks can block a command before it runs, but Sonar warns that ["a regex denylist catches the failure you already imagined"](https://www.sonarsource.com/blog/claude-code-hooks-and-how-sonar-vortex-verifies-ai-code), and that the hooks themselves need protecting like any security code. A sandbox limits what a mistake can reach. Keeping credentials outside the sandbox, with a proxy that adds them on the way out, means there is no secret inside to leak.

Memory needs the same care. [One paper](https://arxiv.org/abs/2609.13889) planted instructions in agents' persistent memory, and on Claude Code the attack carried over to later sessions 81.7% of the time. I read that as a reason to treat whatever an agent wrote for itself as untrusted input.

I recommend taking away one side of the trifecta from every unattended run. If it reads strangers' text, it holds no secrets or it cannot send anything out. Then set caps on rounds, time and money in the code that runs the agent, where the agent cannot argue with them.

## A model or a skill changed: evals

Your prompts stay the same and the model under them does not. Without a fixed set of cases, you find out from a bad week.

You can swap and watch, which costs nothing until it does. You can re-tune the prompts to the vendor's guide and run a quick check. Or you can keep a suite. It does not need to be large: Anthropic's research team [started with about 20 queries](https://www.anthropic.com/research/multi-agent-research-system), because early changes had big effects. Its [playbook for teams](https://claude.com/blog/the-ai-native-sdlc-playbook) suggests 20 to 50 real tasks, run on any change to the instruction file, skills or hooks, with every production incident added as a case.

Sources disagree on the bar. That playbook wants a drop in the pass rate reviewed before the change merges. Uber finds that [evals that pass 70%-90% of runs can be more useful than those that pass 100%](https://www.uber.com/us/en/blog/optimizing-ubers-agent-skills), because a perfect score may mean the eval misses something. And one run proves little. Macroscope runs each model three times, since ["a single run of a nondeterministic system is an anecdote"](https://macroscope.com/content/ai-code-review-benchmark-best-models).

I recommend cases taken from your own failures, for the few skills you use daily, graded by code wherever code can decide. Use the same suite to remove things. Uber replays real prompts with and without a skill, and some skills retire as models improve. Few teams delete scaffolding, and it is the cheapest improvement here.

## Bugs show up only live: a release watch

The core post ends the line at a verified deploy. Some bugs pass every check and still break for real users.

LaunchDarkly tells such a story. A routine cleanup went out behind a guarded release, which compares exposed users with a control group. Errors showed up among the exposed users and none in the control group, and [the release rolled itself back](https://launchdarkly.com/blog/our-ai-software-factory-saved-me-from-an-incident/) before most users saw it. LaunchDarkly sells this, and it needs enough traffic to compare.

Anthropic's playbook describes a version without a control group. A script watches a metric. A small drift is only logged, a larger one starts an agent that may read and diagnose, and only the largest lets it act, by opening a pull request or running an approved runbook.

I recommend that second shape for a small product: a script decides that something is wrong, the agent explains it, and a person confirms the rollback. Watch for a set window after each release, and treat a missing signal as a failure. Silence looks a lot like health.

## Agents have nothing to do: product bets

If all of this works, the slow part moves to the front. The Software Factory guide puts it this way: ["A factory that can build anything will sit idle waiting for someone to say what."](https://thesoftwarefactory.site/playbook/keep-the-line-fed/) Its warning signs are easy to recognise, such as engineers inventing work to keep the sessions busy.

Agents can draft specs from support tickets, errors and usage, and people accept, reject and rank them. You can also build a throwaway prototype and decide from something you can touch. What I would not hand over is the choice itself.

I recommend five lines at the top of any real ticket: the problem, who has it, what success looks like, what result would make you stop, and who decides. The fourth is the one people leave out.

## What I would skip or postpone

People use all of these, and some of them work well in the right place. This is my current judgment from the research, not a test I ran on each one.

| Part | Why I would wait | What would change my mind |
|---|---|---|
| Agent swarms | Writers in parallel make conflicting decisions | Work that splits by file, or read-only research |
| Code index or knowledge graph | Search tools go a long way | Measured misses on your own questions |
| Memory product | Plain files do well | Facts that change over months and get lost |
| Generic skill packs | Written for nobody's domain | It beats no skill on your cases |
| No human review | Needs proof the builder cannot see | Holdout scenarios, for one class of change |
| Vendor factory, or your own platform | You carry the lock-in or the upkeep | A named limit you have already hit |

**Swarms.** The evidence depends on the work. Anthropic's multi-agent system [beat a single agent by 90.2% on its internal research eval](https://www.anthropic.com/research/multi-agent-research-system), and such systems used about 15× more tokens than chats. For code, Cognition went from arguing against multi-agent designs to using them when ["writes stay single-threaded"](https://cognition.com/blog/multi-agents-working), and still calls the unstructured swarm "mostly a distraction". One writer, and helpers that read, is where I would stay.

**Indexes and memory.** A [source-code study of eleven coding agents](https://arxiv.org/html/2609.00006) found that none of them retrieves code with vector embeddings. On memory, Letta put conversation history in a file, gave the agent search tools, and [scored 74.0% on a memory benchmark, against 68.5% reported by a dedicated memory product](https://www.letta.com/blog/benchmarking-ai-agent-memory). Letta sells an agent platform, so weigh that. A notes file and git are still a good place to begin.

**Skill packs.** In Vercel's evals of its own documentation skill, [the skill was never invoked in 56% of cases](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals). A pack adds many skills that may not fire, and you did not write any of them. Write a few for work you repeat.

**No human review.** StrongDM's loop [runs until holdout scenarios pass](https://factory.strongdm.ai/principles), checks the builder is not supposed to train itself on. Without something like that, removing the reader removes the last independent check. With it, I would still go one class of change at a time.

**Platforms.** Buying the whole line ties the part that changes fastest to one vendor. Building your own runtime makes you a platform team. I would rent the machines, use an existing harness, and own the workflow, the rules and the checks.

## Where to start on Monday

Open your last ten merged changes and mark where each one waited, and what you corrected by hand. If the same correction shows up twice, start with the learning loop. If the changes sat in review, start with the risk map. If runs already happen while you sleep, do the hard limits first, because that one should not wait for a signal.

Add one part, give it a number and a date, and be ready to take it out. My research is collected in [the builder](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV), where each decision comes with its options and a way to measure it. If you think I put something on the wrong list, tell me what you measured. That is the part of this post I most expect to change.
