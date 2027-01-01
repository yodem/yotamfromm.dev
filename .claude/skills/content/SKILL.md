---
name: content
description: "Content pipeline for Yotam's site, one step at a time, always a status: draft item. Steps: ideate (capture an idea, open a run), sources, thesis (his words verbatim), evidence (quotes word for word), outline, draft (his voice; Hebrew, or English for developer), cite-check, image, label, publish-check (blockers only), revise (learn from his edits), social (schedule posts), facebook (Hebrew Facebook text)."
user-invocable: true
argument-hint: "<phase> [args]"
allowed-tools: [Bash, Read, Write, Edit, WebFetch]
metadata: {author: "Yotam Fromm", version: "1.0.0"}
---
# /content: the content pipeline (Phase 4, site v3)

This skill is a router. Pick one phase, read its file, and follow it. Never load more than one phase file per run.

## Hard rules (every phase)
- **Developer content follows the page "Web · Developer writing: posts, project pages and How I work"** of the Trove
  book "Yotam's Website Rules" (`cmvne838b05wr0jujsbpxgmzy`; Yotam, 2026-10-27). Every draft and review loads it first.
  Where the two disagree, `voice/developer.md` wins in questions of voice, and the book in everything else.
- **Yotam has one voice for all writing: the Trove book "Voice Store — yotam-fromm"** (`cmueh5b770twep80i9ivuhuh9`; Yotam,
  2026-12-31). `voice/<mode>.md` is a copy of its pages. Never edit the copy: the `trove:book-writer` agent changes the
  book, then `node web/scripts/content/pipeline.mjs voice-pull` brings the copies up to date.
- **The pipeline never writes `status: published`.** There is no flag for it.
- **The thesis is his:** the model asks for it and never invents one. His thesis, typed or dictated, may be edited
  from his own claims into one paragraph, which counts only after he approves it (`/content thesis` step 3).
- **Quotes match their source word for word:**
  - The words are compared, letters and niqqud; punctuation, te'amim and quote marks are not.
  - ה׳ equals the Tetragrammaton.
  - A source that cannot be read is `source-unavailable` and goes to Yotam.
- **No invented facts about Yotam.** Facts come from his own material or from approved CV facts only.
- **No visitor data reaches a model:** no comments and no subscribers.
- **Drafting provider:** Claude now. The Gemini adapter is off.
- **Never "phil" in copy.**

## Phases

| Phase | When to use | File |
|---|---|---|
| `ideate` | Step 1: capture an idea of Yotam's, choose its mode, open a run folder (`<idea> \| --propose [mode]`) | `phases/ideate.md` |
| `sources` | Step 2: gather sources for a run (Trove, Sefaria, web) without quoting yet | `phases/sources.md` |
| `thesis` | Step 3: capture the thesis verbatim from Yotam, never written by the model | `phases/thesis.md` |
| `evidence` | Step 4: capture each quote with its source and verify it word for word | `phases/evidence.md` |
| `outline` | Step 5: outline the argument claim by claim; Yotam approves each claim | `phases/outline.md` |
| `draft` | Step 6: draft in his voice from the approved outline: Hebrew for philosopher and together, English for developer | `phases/draft.md` |
| `cite-check` | Step 7: check every quote (or every number); rewrite a failing paragraph once, then `[NEEDS REVIEW]` | `phases/cite-check.md` |
| `image` | Step 8: make the item's image from its own content, as a draft | `phases/image.md` |
| `label` | Step 9: propose mode, type, category, series and tags for Yotam to accept | `phases/label.md` |
| `publish-check` | Step 10: list what still blocks a draft before Yotam reviews it; never publishes | `phases/publish-check.md` |
| `revise` | Step 11: learn from Yotam's edits and propose voice-profile changes he approves | `phases/revise.md` |
| `social` | Step 10b: social posts for a finished item (text, Gemini image, scheduled in Chrome): `<slug> [--channels facebook,linkedin] [--at 'YYYY-MM-DD HH:MM']` | `phases/social.md` |
| `facebook` | Turn a site post into a 2-3 paragraph Hebrew Facebook post; writes a file, never posts | `phases/facebook.md` |

## How to run

1. If the first word of the arguments is a phase in the table, that is the phase. Everything after it is the phase's arguments: inside a phase file, `$ARGUMENTS` and `<slug>` mean those arguments, without the phase word. This rule wins over every rule below.
2. No arguments at all: print the table and stop. There is no default phase.
3. The arguments are a single bare word that is not in the table: print the table and stop.
4. Anything else is a request in Yotam's words, whose first word is not a phase: infer the phase from the request. If two phases fit, ask which one. Do not guess.
5. Open exactly one file with the Read tool (not `cat` through Bash), `${CLAUDE_SKILL_DIR}/phases/<phase>.md`, and follow it as if it were this skill's body.

## Overview

These are human-in-the-loop steps that draft content for Yotam's site in his voice. The output is always a
`status: draft` item. Publishing happens only when he clicks publish in the admin panel.

```
ideate → sources → thesis (his words, verbatim) → evidence (word for word) → outline (he approves each claim)
→ draft (his voice: Hebrew for philosopher and together, English for developer) → cite-check (rewrite once, then [NEEDS REVIEW]) → image → label
→ publish-check → his edits and approval → revise (learns from his rewrites)
→ social (posts only: Facebook for philosopher/together, LinkedIn for together/developer; text, Gemini image,
  scheduled in Chrome for 09:00 the next day once the item is published; see social.md)
```

## Modes and checks
| mode | voice file | check |
|---|---|---|
| developer | `voice/developer.md` | facts: numbers and claims against his repos and approved `cv-facts.json` |
| together (יחד) | `voice/together.md` | both checks |
| philosopher | `voice/philosopher.md` | citations: quotes word for word against the source (Sefaria) |

## Run folder: `content-runs/<slug>/`
| file | written by | content |
|---|---|---|
| `idea.md` | ideate | his words, the proposed mode and type |
| `meta.json` | ideate, label, image | mode, type, slug, title, category, tags, series, publishedAt, createdAt (optional: else the earlier of today and publishedAt), run, image |
| `sources.md` | sources | candidate sources with exact refs |
| `thesis.md` | thesis | his thesis between `<!-- thesis:start -->` and `<!-- thesis:end -->` |
| `evidence.json` / `quote-results.json` | evidence | quotes with their source; the checker's verdicts |
| `repos.json` | evidence | repo excerpts that back Developer claims |
| `outline.md` | outline | claims, `- [x]` when he approved them |
| `draft.md`, `body.md`, `handed-over.md` | draft | the draft, the body handed over, the copy kept for revise |
| `cite-report.json`, `labels.proposed.json` | cite-check, label | reports |
| `facebook.md`, `linkedin.md`, `social.jpeg` | facebook, social | the social posts and their shared image |

The deterministic steps are code and exit codes in `web/scripts/content/pipeline.mjs`, tested in
`web/tests/unit/pipeline*.test.ts`. Run `node web/scripts/content/pipeline.mjs` with no arguments for the list.
