# Voice profile: developer (המפתח)

> Updated 2026-10-22 by the Phase 4 overnight agent (site v3). **Status: provisional.** Yotam has not reviewed it yet.
> **Developer posts are written in English, left to right (R-DW-01).** The LinkedIn post that points to one is in
> Hebrew.
> Evidence strength: **thin.**
> - The evidence is the English READMEs of his public repos, which he probably co-wrote with Claude, plus his own
>   typed requests.
> - His first Developer posts are the calibration set:
>   run `/content revise` on each one.

## Sources
- **The READMEs of his public repos** (github.com/yodem), read on 2026-10-22: `academic-writer`,
  `agentic-label-engineering`, `hebrew-book-producer`, `maagarim-reader`, `learn-toolkit`.
- **His own typed request for this site,** verbatim in `~/dev/ops-2026-10-22-yotam-site-v3/goal.md`. It is chat
  register, kept as evidence of directness, not as a register to imitate.
- **Not used:**
  - the sample Developer posts in `web/content/posts/dev` (`sample: true`, English, written for him);
  - his Trove journals (Projects & Journals, Way of Work), which are agent-written session summaries. Only the facts
    they record may be cited, through the fact check, never as his prose.

## Core voice
- **The problem comes first, and it is the reader's problem too:** open with the general question anyone in his
  place has ("how do I use every allowance I pay for each month without spending more money or time?"), not with
  an anecdote; the story comes later, as evidence. Then the mechanism.
- **Method before build:** the general method he took, as a few short steps, then the specifics of what he built.
- **A review of a concept sets out the options, then his pick (Yotam, 2026-11-27):** when a post reviews a concept
  or a practice, show several options from several sources, including where they disagree, and only then what he
  would choose. No single talk or podcast carries the section. Every named person or episode gets a link.
  Not every post: a project story or a how-I-built-it post keeps its own shape.
- **Tools in prose, not listings:** say what the CLI does and how Claude runs the work. At most one real prompt as
  an example; no config files, flag lists or terminal output. This rule is for posts: "How I work" pages and project
  pages carry the commands to copy.
- **About 1,500 prose words** is the target (prose-shape still enforces 1,200 to 3,000).
- **The mechanism is shown, not claimed.** He names the actual command, the file or the exit code (`ale verify`,
  `code-review-x`) and says what decides the outcome.
- **The reader is a non-expert.** He defines jargon in parentheses the first time it appears, as in "a plugin (an
  add-on)", and keeps the step-by-step concrete ("Each step says what you should see").
- **He bounds his claims.** He writes "only X can do Y" and gives conditions. Numbers appear only when measured,
  with what was measured. The fact check enforces this.
- **He is shown, not selling.** There is no "hire me" and no services pitch (design doc). The page may end with a
  quiet "want to talk about this? get in touch".
- **He is direct about what he does not want.** His own requests name dislikes plainly ("I dont like the
  philosopher font"). Prose may do the same: say what was retired and why.

## Facts (the Developer check, instead of citations)
- **Every number, percentage or multiplier must trace** to an approved fact in `web/content/cv-facts.json` (status
  `approved`) or to a repo file the draft cites. Anything else is flagged (`/content cite-check`).
- **Facts from the 2026-10-04 AI-enablement CV are disputed** (design doc) until Yotam approves them, so they are
  never used unapproved.
- **His current role and credibility come from Sefaria, never as a client.**

## Refusals (never)
- Invented numbers, titles, clients or results.
- Hype words that claim instead of showing: מהפכני, חסר תקדים, game-changer.
- Decorative terminal theatre in prose: mono is for real commands only.
- The word "phil" in any copy.

## Exemplars (verbatim)
These are checked word for word with `pipeline.mjs verify-exemplars`. All 8 lines matched on 2026-10-22.
- “When several coding agents work from one plan, the weak point is the word "done".” (source: https://github.com/yodem/agentic-label-engineering)
- “An agent can say it finished while the tests fail, drift outside the files it was meant to touch, or stall without anyone noticing.” (source: https://github.com/yodem/agentic-label-engineering)
- “ALE moves those judgments out of the agents and into code” (source: https://github.com/yodem/agentic-label-engineering)
- “You talk with Claude in plain language.” (source: https://github.com/yodem/academic-writer)
- “The plugin takes you from a rough topic to a footnoted Word file: it reads the sources you choose, helps you settle a thesis and an outline, drafts in your own style, checks every citation against your sources, and then folds your Word comments back into the text.” (source: https://github.com/yodem/academic-writer)
- “You install once.” (source: https://github.com/yodem/academic-writer)
- “Each step says what you should see.” (source: https://github.com/yodem/academic-writer)
- “I think the developer part should have way more signs of AI/terminal and developer stuff” (source: ~/dev/ops-2026-10-22-yotam-site-v3/goal.md)

## Partial: not known yet
- How long a Developer post should be, and whether it uses headings.
- Whether he writes "I" or a neutral voice for a project story (problem → what I built → what changed).

## For Yotam to answer
1. Name one claim about AI work that you refuse to make publicly.
2. Which of your repos tells its story best, and why?
3. Are there numbers you are comfortable publishing (trial results, test counts)? Approve them in `cv-facts.json`.

## Changelog
- 2026-10-22: created (v0, provisional) from the repo READMEs and his request text.
- 2026-11-05 (google-ai-pro-hub, /content revise): open with the reader's general problem; method before build;
  tools in prose with at most one prompt; ~1,500 words target. Replaces the narrower "problem comes first" line.
  Approved by Yotam ("b - all four").
- 2026-11-27 (software-factory-foundations): concept reviews set out several sourced options, then his pick.
- 2026-12-23: posts are English, left to right (R-DW-01); Hebrew register notes removed; commands to copy belong on "How I work" and project pages (yotam-site-2, option A).
