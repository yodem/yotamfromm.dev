---
mode: developer
type: article
title: 'What goes in the repo, and what goes in the LLM wiki'
summary: >-
  Where should your agents' memory live? The options for knowledge about one
  repo, knowledge across repos and short-term memory, what I recommend for each
  (close to the Sochnei HaBina podcast), and what an audit of my own setup
  found.
category: knowledge-systems
tags:
  - knowledge-management
  - llm-wiki
  - trove
  - claude-code
  - software-factory
lang: en
status: published
publishedAt: '2026-11-26'
source:
  kind: pipeline
  ref: content-runs/repo-docs-vs-llm-wiki
  note: נוצר בצינור התוכן; ממתין לעריכה ולאישור של יותם
comments: false
sample: false
image: {"src": "/media/repo-docs-vs-llm-wiki/cover.webp", "alt": "ארגז כלים מעץ ובתוך מכסהו מדריך מקופל, על מדף נמוך, ומעליו כוננית גבוהה של כרכי עיון כרוכים", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): What goes in the repo, and what goes in the LLM wiki\nCentral idea: Whatever is specific to a repository belongs in its docs folder; knowledge that spans repos or a whole company belongs to a higher layer, the LLM wiki.\nShow this one concrete image from the text: a wooden toolbox with a folded manual tucked inside its lid, standing on a low shelf, and above it a tall bookshelf of bound reference volumes\nWhy this image (the sentence or idea it illustrates): repo knowledge travels with the code like a manual inside its toolbox; the wiki is the shared shelf above\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
updatedAt: '2026-12-15'
---
A few days ago someone in a developers' group I am in asked a question I keep hearing: where should the memory of my agents live, so that it is available to them both on my laptop and in the cloud? In git? In Linear? In Trove? The answers split at once. One person said git. Another said a monorepo with all the product definitions. Another keeps tickets in Linear and broader books per domain in Trove. Another starts every task from a separate context repo. And one added an unpopular opinion: memory is not only markdown files somewhere; the comments and docstrings in the code are memory too, and they need upkeep like anything else.

I think most of these answers are right, each for a different kind of knowledge. My claim is simple. Whatever is specific to a repository belongs inside that repository, in its docs folder, so that an agent never has to go to an external service to understand it. A content repo documents there how its content is written; an engineering repo documents there how it tests, writes code and follows its practices. Broader knowledge, such as how this repo's architecture relates to other repos or the practices of a whole company, is a separate and higher layer, and that is the layer an LLM wiki is for.

This post goes layer by layer. For each one I lay out the options you have, then what I recommend. My recommendations end up close to what the hosts of the Hebrew podcast Sochnei HaBina (AI Agents) described in their episode on building a software factory, and I say where. At the end I turn the same rules on my own setup, because I ran an audit of it while writing this, and it does not pass yet.

This post is also the knowledge part of my Software Factory series. In [the first post](/developer/blog/software-factory-foundations/) context and knowledge are the foundation under every station of the line, and [the post on the core decisions](/developer/blog/software-factory-core-components/) gives the short version of what follows here: what lives in each repo, and what lives in an LLM wiki as the company's second brain.

## Two questions hiding in one

When people say memory for agents, they usually mean two different things.

The first is memory of what happened: what the agent tried yesterday, which approach failed, what I corrected. That is short to medium term, and it belongs to a task, a session or a project.

The second is knowledge of how things work: how this repo is built and tested, why it is structured the way it is, which rules a change must follow, how it connects to other systems. That is long term, and it changes only when the system changes.

Once you split the two, the group's answers sort themselves by scope. Linear holds what one ticket needs. A repo holds what one codebase needs. A context repo or a wiki holds what many codebases share. And the platform an agent runs on holds the short-term notes of that agent. Most of the disagreement was about which layer each person was looking at.

## Why a second brain, and what goes in it

The term comes from Tiago Forte's [Building a Second Brain](https://www.buildingasecondbrain.com/): a trusted place outside your head where you capture what you learn, organise it by the project it serves and use it to make something. Agents need it more than people do, because a person forgets slowly and an agent forgets everything when the session ends.

What the agent learned yesterday, the reason a module is shaped as it is, is gone unless it was written where the next session will read it. OpenAI's [harness engineering](https://openai.com/index/harness-engineering/) post puts it from the agent's side: knowledge it cannot reach while it works does not exist. A decision that lives in a chat thread or in a senior engineer's head is invisible to it.

That is why "document everything" is the advice I hear most, and it is easy to read wrong. It does not mean logging every step, and it does not mean loading every document into every session. In the Trove book I keep on running Trove as an LLM wiki, I wrote it this way: "every decision, constraint, lesson and resume point has a defined home and is written there at the end of the task that produced it." A defined home means nobody decides each time where a thing goes. At the end of the task means writing is part of finishing, not a separate chore, because, as the same book says, "A wiki that depends on the person remembering to write is stale within a week."

Writing everything down is not the same as feeding everything to the agent. The [AGENTS.md study](https://arxiv.org/abs/2602.11988) I return to below found that repository overviews did not help, and a later [two-agent ablation](https://arxiv.org/abs/2607.27250) on Claude Code and Codex found that the context strategy did not measurably move correctness: the agents failed on implementation skill, not on repository knowledge a context file could supply. And a wrong doc is worse than none, because the agent trusts it. So my version is: document every decision, rule and lesson in a known place at the end of the task, and load little.

## Why Git

For anything about code, my default home is Git, next to the code. The idea is older than agents: [docs as code](https://www.writethedocs.org/guide/docs-as-code/), as the Write the Docs community describes it, means writing documentation with the same tools as code, version control, plain text, code review and automated tests, so a merge can be blocked when a feature arrives without its docs.

For agents, Git adds three things. Every agent that can clone the repo can read the knowledge, on a laptop, a dev server or a cloud sandbox, with no extra key or retrieval path. The docs change in the same pull request as the code, so the reviewer sees both and the history says why a rule changed. And a check in CI can warn when the code moved and the doc did not.

Git has limits. Markdown in one repo fits one codebase and gets awkward when a service spans several repos, and some knowledge is not about code at all: research, the reasons behind a product decision, notes from a podcast. That is where the second brain moves up a layer, and where the approaches differ.

## The approaches to a second brain

Most setups mix two or three.

**Personal notes.** Forte's method in a notes app such as Notion or Obsidian: you capture, file by project and summarise in your own words. It is built for a person to read; an agent can read it, but it is only as fresh as your discipline.

**The LLM wiki.** Andrej Karpathy's [LLM wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) idea file turns the work around: raw sources go in unchanged, and the agent compiles them into linked markdown pages. In his words, "the wiki is a persistent, compounding artifact." I ran this pattern in an Obsidian vault for about half a year, then retired it and kept Trove for personal knowledge; the only LLM wiki I still run is a team wiki at work, in Git. Its weak points are claims that turn wrong silently, an index that stops scaling, and nobody reviewing what the agent wrote.

**A context repo in Git.** The approach of the hosts of [Sochnei HaBina](https://podcasts.apple.com/il/podcast/id1827765376?i=1000799503279) and of Hoegun You, both below: one repository for cross-repo knowledge, a map of repos and shared skills, cloned next to the working repos. It keeps every benefit of Git, and someone has to own it.

**A curated library.** Books that agents search and cite on demand, as I use [Trove](/developer/blog/llm-wiki-source-of-truth/). [Sahar Carmel](https://www.linkedin.com/in/saharcarmel/), Trove's co-founder and CTO, keeps only stable, curated knowledge in the library and fetches fast-changing docs from their source; since he builds the product, I judge his claims about it on my own runs. A library can also mirror a Git docs folder, so the two are not a strict choice.

**Fact-extraction memory.** Services that read your sessions and store extracted facts in a database. In a memory bake-off I ran in October, they did not beat keeping the original text and searching it, and an extracted fact cannot be quoted back word for word.

| approach | who writes | lives in | weak point |
|---|---|---|---|
| personal notes | you | notes app | freshness depends on you |
| LLM wiki | the agent | markdown, often Git | silent wrong claims |
| context repo | the team, in PRs | Git | needs an owner |
| curated library | agent proposes, you approve | a service | another tool to reach |
| fact extraction | the product | a database | cannot quote |

No source I found compares a shared store with repo-local files on delivered work, so what follows is a recommendation from what I run and read, not a measured result.

## Knowledge about one repo: the options

There are five common ways to give an agent what it needs to know about a single repository.

The first is to write nothing and let the agent explore. For one small repo this works: the agent greps, reads and gets there. The podcast hosts make the case against it at scale: when an epic touches ten or twenty repositories, researching all of them again on every ticket is simply not scalable.

The second is one big instruction file, a long `CLAUDE.md` or `AGENTS.md` that tries to hold everything. It is loaded into every session, so every line costs context on every turn, and it rots because nobody can check it. A study of these files across several coding agents found that they do not generally improve task success while raising cost by more than a fifth; agents followed specific instructions well, but overviews of the repository did not help ([Gloaguen et al., Evaluating AGENTS.md](https://arxiv.org/abs/2602.11988)).

The third is a short instruction file that points into a docs folder. The file holds what the agent needs every time (commands, hard rules) and the address of everything else; the docs hold the depth and are read on demand.

The fourth is the podcast's version of the third: a vendor-neutral folder in every repo (they use `.ai/`, so the knowledge is not tied to one tool's directory) with a fixed set of entry files, such as product, architecture, implementation and contributing, plus a drill-down tree for complex areas. The agent reads the lean top level, sees which area is responsible for what, and only then opens the detailed file and the code.

The fifth is the code itself: comments and docstrings that carry the why, the traps and the data contracts, read by the agent at exactly the moment it is about to make the mistake. One developer's rule for his agent's memory puts it well: the codebase is the source of truth, so the wiki should only store what the code cannot tell you ([Onkesh Bansal, The three-tier memory layer](https://onk3sh.github.io/post/agent-memory-three-tiers/)).

**What I recommend.** The third and fourth together, with the fifth always on. A short pointer file, a docs folder in the repo with a small fixed set of entry files, decision records next to the code, and comments that explain why. The test for each line comes from the Agentic AI Foundation: ask whether knowing it would change what the agent does; if not, it belongs somewhere else ([AAIF, Writing an effective AGENTS.md](https://aaif.io/blog/writing-an-effective-agents-md)). My own convention, which this site already follows, looks like this. The root `CLAUDE.md` holds three lines:

```text
- Read docs/README.md first.
- Read docs/product.md and docs/architecture.md before any plan.
- Add an ADR when a decision changes the architecture.
```

Behind them sit an index with a last-reviewed date per file, a product file, an architecture file with a size cap, and an `adr/` folder with one decision per file. The podcast names its files differently, but the idea is the same: fixed entry points, lean at the top, deep below, and nothing that depends on one tool's folder.

OpenAI's harness team reached the same shape: one big `AGENTS.md` failed, so it became a 100-line table of contents over a `docs/` system of record, kept fresh by linters and an agent ([OpenAI, Harness engineering](https://openai.com/index/harness-engineering/)). I am taking this shape at work.

![A small folded map on top of a card-index drawer full of tabbed cards, with a thick bound ledger set apart beside them.](/media/repo-docs-vs-llm-wiki/map-not-manual.webp)

## Knowledge across repos: the options

Some knowledge belongs to no single repository: how systems connect, which repo owns which part of a product, the practices every repo should follow, research you want every project to use. Here the options are wider.

You can copy it into each repo, and the copies drift the first time one changes. You can sync it from a central repo with a script that checks the copies in CI. You can keep it in a context repo or a documentation hub in git that agents open next to the code; Hoegun You did this for eleven repositories after rejecting a wiki, because a wiki is separate from the code, goes stale and needs its own retrieval path ([Hoegun You, Agents forget, so I write it down](https://dev.to/kenhyou/agents-forget-so-i-write-it-down-3kp0)). You can keep it in an LLM wiki or curated library that agents read on demand.

The podcast's answer is a central AI-context repo: a company map of which repos belong to which product area, the high-level architecture across them, and the generic skills, with each repo's entry file pointing to it. Every repo is onboarded on its own, and then the context repo is onboarded across all of them.

**What I recommend.** A central layer that holds only cross-repo knowledge, with each repo pointing to it and never the other way around. For a team whose agents run in the cloud, a context repo in git is the safest form. For my own work I use Trove as that layer, as I described in [my post on running an LLM wiki](/developer/blog/llm-wiki-source-of-truth/), because much of what I keep there is research that spans many domains, not only code. My convention adds one rule I would keep in any setup: when the repo and the central layer disagree, the repo's decision record wins, because it was reviewed together with the code. It is the split I recommend in [the core of a software factory](/developer/blog/software-factory-core-components/). And for a small setup, I said in the group what I still think: if your memory is one or two markdown files, you probably do not need an external service at all.

## Short-term memory: the options

The last layer is what the agent learns while it works.

The tool's own memory is the default: Claude Code keeps notes per repository from your corrections and preferences. A per-task run folder is the podcast's addition: a folder per ticket that holds the chain of specs (product, technical, implementation) and a journal with a timestamped line for every loop, review and piece of feedback, so a later session, or a later bug hunt, can see why a decision was made. Fact-extraction products, covered above, are a third, and session transcripts can be searched as a last resort.

**What I recommend.** The tool's memory plus a run folder per task, and two paths out of both: promote and expire. A note that proves true and keeps mattering moves up, into the repo's docs if it is about this repo, into the central layer if it is about all of them. A note that duplicates a rule you already wrote, or names a tool you retired, gets deleted. The podcast adds the mechanism I want most: a retrospective agent that runs when a human approves a pull request, asks what the human corrected and which context gap caused the wrong assumption, and opens a pull request against the docs that the owning team reviews. The hosts call it the part most companies miss.

```text
code, comments, tests
   the truth about now
        |
CLAUDE.md / AGENTS.md
   short, always loaded,
   points into docs
        |
docs/ and docs/adr/
   this repo, read on
   demand, same PR
        |
context repo or wiki
   across repos, the
   company, research
        |
run folder and tool
memory: short, then
promoted or expired
```

The layers by scope. The line between docs and the wiki is whether the knowledge belongs to one repository or to many; the line between memory and docs is whether it has proved true.

## Keeping it fresh

Every layer goes stale, so each needs a check. In the repo, a script can compare each doc's last-reviewed date with the code it covers. Mine runs in CI on every push in this repo:

```bash
python3 scripts/docs-fresh.py .
```

It fails on errors such as a missing core file, and only warns on a stale doc. Today, two days after the docs were written, it shows warnings: the content changed and the architecture file has not caught up. So the honest description is warned, not blocked. The podcast's answer covers both layers at once: hooks for the mechanical part, and the retrospective agent for the knowledge part.

## What my own audit found

While writing this I asked a separate agent session to audit my setup against this post, read-only. The rule held up. My setup mostly does not follow it yet.

Only this site has the full docs convention, the pointer file and the check in CI. Most of my other repos with a docs folder have none of the core files, and a few have no docs folder at all. Some repos still have instruction files of hundreds of lines, and one keeps a full copy of its instruction file in `AGENTS.md`.

Knowledge about single repos lives in Trove as a pattern, not as one exception: the rules for how I write developer posts on this site live in a guidebook chapter there, and plugin specs and changelogs that belong in their own repos sit there too.

The tool memory is mostly not memory. A large share of the notes repeat rules I already wrote into my global instructions, another large share is stale, naming tools and repos I retired or renamed, and the rest are repo facts or lessons waiting to be promoted.

The moves follow directly from the rule. The site's writing rules move into its docs folder and the drafting step reads them from there. The core docs and the check go into my other active repos. The site's Trove book shrinks to a pointer. Repo facts in memory are promoted, and the duplicates and stale notes are deleted.

## A test you can run today

Clone one of your repositories into an empty folder and start an agent there with no external tools. Ask it how to run the tests, why the code is structured as it is, and what a change must pass before it merges. Whatever it cannot answer from the repo is either missing from the docs, or it is knowledge that belongs one level up. Then open your agent's memory and sort each note: promote it, move it up, or delete it. I failed this test on most of my repos, and the list of gaps is my plan for the next weeks.
