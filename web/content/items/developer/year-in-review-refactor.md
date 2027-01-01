---
mode: developer
type: post
title: Your Wrapped won't make you better next year. A review might.
summary: >-
  A year-end card counts what you did. I had agents review my whole year
  instead: plan first, my approval, then the work. What came out, what failed,
  and two prompts for your own 2027.
category: ai-workflow
tags:
  - claude-code
  - workflow
  - planning
  - llm-wiki
  - knowledge-management
  - measurement
lang: en
status: published
aiAssisted: true
publishedAt: '2027-01-01'
image:
  src: /media/year-in-review-refactor/cover.webp
  alt: >-
    An open logbook with blank ruled lines and a small screwdriver across it on
    a workbench, beside one glossy blank card standing on its edge
  prompt: >-
    Make one illustration for an article on a personal website.


    THE PIECE

    Title (for your understanding only; do not write it in the image): Your
    Wrapped won't make you better next year. A review might.

    Central idea: A count of the year tells you what happened; reading the log
    of the year and repairing what keeps failing makes the next year better.

    Show this one concrete image from the text: an open paper logbook with blank
    ruled lines on a workbench, a small screwdriver lying across it, and beside
    it a single shiny blank card standing on its edge

    Why this image (the sentence or idea it illustrates): the card ends with
    sharing, the review ends with changes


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
  ref: content-runs/year-in-review-refactor
  note: נוצר בצינור התוכן; ממתין לעריכה ולאישור של יותם
comments: false
sample: false
updatedAt: '2027-01-01'
---
What should a developer do with a year of work? Every platform has an answer ready: it counts your songs, your commits or your hours, and hands you a card to share. A developer's Wrapped is a bit of fun, but it is not meaningful. What is meaningful is to look at your whole year and then run workflows on what you find, so that next year you work better.

Here is how I did that at the end of December, what came out of it, what did not work, and two prompts you can adapt for your own 2027.

## A count tells you what happened

The format comes from [Spotify Wrapped](https://en.wikipedia.org/wiki/Spotify_Wrapped), and developers now have their own. One [community-built GitHub Wrapped](https://github.com/orgs/community/discussions/214951) turns your public activity into commits, top languages and most active repositories.

These cards are fun. But a commit count cannot tell me which mistake I corrected five times, which job sends a report nobody opens, or which page of my notes is wrong. Those are the things that will slow me down in January.

The material for a better review is already on your disk. Claude Code keeps its session transcripts under `~/.claude/projects`. By default it deletes old ones after about a month, so raise `cleanupPeriodDays` in its settings now if you want a full year next time. Git keeps what changed. Your notes keep what you believed at the time. Together they show how you worked, and not only how much.

## The method, in five steps

**First, list everything you do.** Repositories, scheduled jobs, notes, agent instructions, and also the areas with no repository at all. Each item needs evidence, such as a path, a page or a job name. An area that is missing from the list will not get better.

**Second, measure before you change.** Write down a few numbers now, with their source. Where nothing records a number, write that too.

**Third, get one plan, and read it.** Every proposed change says what it brings, which files it touches, how it will be checked and how to undo it. Nothing is built at this stage.

**Fourth, approve once, then let it run.** The agent works through what you approved, and a separate agent checks each change. Anything that cannot be undone still comes back to you.

**Fifth, keep a log and end with an honest list.** Done, live but not fully checked, and left open, each with a reason.

This is the change in one picture:

```text
WRAPPED
year of activity ─► count ─► card ─► share

REVIEW
transcripts, git, notes ─► inventory ─► baseline ─► plan ─► my yes
                                                              │
      next review ◄─ log + open list ◄─ separate check ◄─ build, one change at a time
```

*The card ends with sharing. The review ends with changes, and with a list that the next review starts from.*

## What I ran in December

When Opus 5.6 came out, I asked for something large: identify every part of what I do, from my library and my sites to my plugins and the way I work, then "first a plan but then a workflow, a really deep and long one". It ran on my dev server for about a week.

The plan came first, and the build waited for my approval. Each change carried its own checks and its own way back. The log recorded every decision, so that a fresh session could continue when the context of the old one was full.

The final report does not look like a Wrapped card. Of 210 planned changes, 118 were finished and checked, 15 were live and waiting for one last look, and 77 were open or left out, each with its reason.

The useful changes were mostly small and dull. To-dos, corrections, findings and trials had lived in five places, and now there is one list with one state for each item. A nightly job that wrote a file nobody read was stopped. Small, clear tasks now skip my [software factory](/developer/blog/software-factory-foundations/), because a comparison showed they did not need it.

## The wiki needed its own review

My notes live in Trove, a hosted library that my agents read from (I described it in [the post about my LLM wiki](/developer/blog/llm-wiki-source-of-truth/)). A wrong page there is worse than a messy one, because an agent will follow it with confidence.

So the library got a review of its own. A read-only workflow went over 136 books and gave each one exactly one action: 53 to keep, 31 to fix, 12 to rewrite, 17 to move elsewhere, 4 to merge, 11 to delete and 8 to unsubscribe from.

The most useful finding was about the writers and not about the pages. Of 26 maintenance instructions, 25 forbade removing a page. I had built a library that could only grow. Some of my automatic jobs also kept adding journals and archives, so any page I cleaned would have come back.

That gave the order of work: fix whatever writes the mess, take a backup, and only then clean. My book on how I work went from about 600 pages to 20. The cleanup is not finished yet.

## What did not work

I could not measure the thing I cared about most. Of the five numbers I wanted as a baseline, three had no value, because nothing had ever recorded them. One of those was how many minutes I spend running all this AI. I cannot claim that the refactor saved me time.

The checks missed things too. In the library review, nine books had an action and no real review behind them, because one helper had returned only a placeholder. A script found that. And after the first cleanup my own verdict was: "It didn't catch everything I wanted it to catch".

One trial produced invented text. I asked a model to read scanned pages again, and it made up the content of pages that were lying sideways, although their headers matched. Twenty pages were enough to see it, which is why a trial comes before a full run.

And 77 open items is a lot. A plan that covers everything is also a plan that nobody finishes. Next time I would ask for fewer changes.

## Two prompts for your own review

I wrote these two for you, out of that run. They are not the prompts I used, which were full of my own paths, and I have not run them in this exact form. Replace everything in `<angle brackets>`, and start in a folder where the agent can read your projects.

They follow what Anthropic says about [prompting Opus 5.6](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6). Start at medium effort, which is the default, and test other levels. If its writing is hard to follow, drop old style rules. Say plainly when the agent should go on and when it should stop, because this model can pause over small things. And a prompt is not a guarantee: a rule that must always hold belongs in a permission setting or a hook (a script that can block an action).

The first prompt is for everything you do:

```prompt
I want to work better in 2027 than I did in 2026. Review how I worked this year, propose what to change, and after I approve, make the changes.

Why: a count of what I did does not help me. I want to find what I corrected again and again, what runs without anyone using it, and what I do by hand that a script could do.

Where to look
- Agent sessions: <~/.claude/projects>
- Repositories: <~/dev>
- Notes and instructions: <path to notes, CLAUDE.md, skills>
- Scheduled jobs: <cron, launchd, CI>
- Work that has no repository: <list it here>
Period: <2026-01-01 to 2026-12-31>. If the logs start later, say from when.

Part 1: review. Read only, apart from files in <review-folder>.
1. List every area of my work, with evidence for each: a path, a job name or a session date. Say what you looked for and did not find.
2. Record up to five baseline numbers with their source. Where nothing records a number, write "not measured".
3. Find what repeats: corrections I typed more than once, failed or unread jobs, duplicate tools, instructions that contradict each other. Count with a script where you can, and read a sample by hand to check the count.
4. Write plan.md, with the most valuable changes first and no more than <15>. For each: the evidence, what it brings me, the files it touches, a check that can fail, how to undo it, and the risk. Prefer removing and simplifying to adding. "Nothing worth changing here" is a good answer for an area.
5. Show me the plan with the decisions only I can make, and stop. Wait for my approval.

Part 2: after I approve, work on your own through the changes I approved.
- Do one change at a time, on a branch or with a backup, and run its check before you call it done.
- Have a separate agent that did not build the change review it against the plan.
- After each change, add to log.md: what changed, the check and its result, and how to undo it. Write it so that a new session could continue from it alone.
- Do not stop for small side effects; report them. If a change fails twice, leave it, write down why, and go on to the next.
- If a fact breaks the plan, correct the plan and tell me. Ask again only if the goal, the cost or the risk changes.

Always ask me first, even after I approve the plan: deleting data, spending money, publishing, sending messages, and changing access or secrets. Session logs can hold private text and keys. Report where a secret is, never its value, and keep private text out of anything you publish.

Finish with a report: what is done and checked, what is live but not fully checked, what is open and why, and the baseline numbers beside the new ones. Then propose one short weekly review that would keep this going.
```

The second prompt is for your wiki, personal or work:

```prompt
Review my wiki so that in 2027 a person or an agent who opens a page can trust it. First report and propose, then, after I approve, make the changes.

The wiki: <path or tool>. Who reads it: <me, my team, my agents>. Its rules: <conventions page, or "none written">.
Pages I do not own or may not edit: <list>.

Part 1: review. Change nothing in the wiki.
1. Save a full copy outside the wiki and open it to confirm that it can be read.
2. Find every writer: people, jobs, hooks and agent instructions that add or change pages. Note which of them can only add and never correct or remove.
3. With a script, list dead links, pages nothing links to, empty sections, duplicate titles, oversized pages, missing owners, and pages not changed since they were created.
4. By reading, find pages that contradict each other, describe a tool or decision that is no longer true, or tell a history where the reader needs the current state. Check a claim against its source, such as the code, the settings or the official documentation, before you call it stale.
5. Use the logs in <session logs or page statistics> to see which pages are read. Keep reads by maintenance jobs apart. A page with no reads is a question for me, not a reason to delete it.
6. Give every page or section one action: keep, fix, rewrite, merge, move, archive or delete, with the evidence. Name the pages you did not read in full.
7. Write the plan in this order: writers first, then small fixes, then rewrites, then removals. Show me the decisions that are mine, and stop. Wait for my approval.

Part 2: after I approve, work on your own in that order.
- Before each edit, read the live page again, because others may have changed it.
- After each edit, read the page back and check its links and its place in the index.
- Before you remove a page, confirm that it is in the copy, move what is still useful, and search for links and scripts that point to it.
- Log each change with the old location, the new one and how to restore it.
- If two sources disagree and you cannot tell which is right, mark the page and ask me. Do not pick one quietly.

Deleting pages needs my yes for the list of pages, not only for the plan. Do not copy private or work-only text into another wiki.

Finish with a report: the counts for each action, what you did not check, and the pages that wait for me. Then turn the script from step 3 into a weekly check that reports only new faults.
```

If your wiki belongs to a team, run only the first part and bring the plan to the people who own the pages.

## After the big run, a small one

A yearly review has the same weakness as a yearly cleanup of technical debt: by March it is out of date. What I trust more is the small version. Every Friday a job reads my week, counts first in code, and gives me findings that I answer with apply, trial or reject. I described it in [how I work](/developer/how-i-work/learning-loop/).

The December run also changed that page: it now brings me at most three decisions. The first short edition is due today, so I cannot say yet whether it works better.

So post your Wrapped if you enjoy it. Then open the first prompt, run only the first part, and read what it says about your year. You can stop there and still know more than a card would tell you.

*Further reading: [notes in the repository or in an LLM wiki](/developer/blog/repo-docs-vs-llm-wiki/) and [capping unattended AI work](/developer/blog/unattended-ai-jobs/).*
