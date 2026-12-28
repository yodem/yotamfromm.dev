---
mode: developer
type: project
title: "hebrew-linguistics-data"
summary: "The Hebrew editorial reference behind two of my writing plugins: nine Hebrew chapters kept in a repository and synced by one script into a single Trove book. What the chapters hold, how the sync and the two readers work, what I checked, and what is broken: the academic plugin's lookup of the book by title currently returns nothing."
category: tools
tags: [hebrew, editing, data, academic-writer]
lang: en
status: draft
hidden: true
publishedAt: "2026-09-07"
updatedAt: "2026-11-04"
comments: false
sample: false
source: { kind: manual, ref: "GH yodem/hebrew-linguistics-data at c905f55 (README, CHANGELOG, chapters/, scripts/sync-to-candlekeep.sh); consumers read-only: yodem/academic-writer at 283e0cc (README, init skill, style_contrastive.py) and yodem/hebrew-book-producer at d094a79 (load-candlekeep-guide.sh)", note: "Current state, checked 2026-11-04: bash -n on the sync script clean; DRY_RUN build 162917 chars, 9 chapters, 12 pages, largest 18894 bytes; 8 of 8 JSON blocks parse; the library book has 12 pages and each of the 9 chapter markers once; academic-writer title lookup with .[] errors, .items[] finds 1 book. The repo has no tests." }
image: {"src": "/media/hebrew-linguistics-data/cover.webp", "alt": "One bound reference book with eight ribbon bookmarks hanging from it, and two cords running from its spine to two small open notebooks on either side", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): hebrew-linguistics-data\nCentral idea: An eight-chapter Hebrew editorial knowledge base, synced into one library book that two writing plugins read from while they work: one source of truth, two consumers.\nShow this one concrete image from the text: one bound reference book with eight ribbon bookmarks hanging from it, two cords running from its spine to two small open notebooks on either side\nWhy this image (the sentence or idea it illustrates): eight chapters in one repository: one source of truth and two consumers\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

`hebrew-linguistics-data` is a repository of Hebrew editorial knowledge: nine Hebrew Markdown chapters that are the source of truth for one book in my Trove library, "Hebrew Linguistic Reference". Trove is a hosted library that AI agents read through a CLI. Two of my writing plugins read that book while they work: `hebrew-book-producer`, which takes a Hebrew manuscript through book production, and `academic-writer`, which helps with academic articles. The one entry point is a sync script that rebuilds the book from the chapters.

```bash
bash scripts/sync-to-candlekeep.sh
```

This page describes the repository as it is now: what the chapters hold, how the sync works, how each plugin finds the book, what I checked and found working, and what is broken or not proven. It is kept up to date rather than told as a history. The page is still a draft.

## What the chapters hold

The repository has nine chapters under `chapters/`, 1,225 lines of Markdown in all. They cover the decisions of the Academy of the Hebrew Language on spelling and grammar, Hebrew connectives (linking words such as "moreover") by register, niqqud (the vowel points) rules, signs of AI writing and their fixes, citation conventions, typography, the author's register, a baseline of style metrics, and a ninth chapter on how Unicode separates niqqud from the cantillation marks of the Bible. The sources are named in each chapter's front matter: the Academy's own site first, then encyclopaedic summaries, editorial blogs and press coverage, and for the AI-markers chapter a list of public pages plus the list of banned openers from the producer plugin's CLAUDE.md. The blog authors' names are left out of this page on purpose.

Each chapter is prose guidance. Eight of the nine also carry one JSON block, so a skill can read a table instead of parsing prose: the connective table, the banned-opener corpus, the niqqud rules, the baseline metrics. The ninth chapter, on Unicode, is tables only. Its range tables were checked against the character database that ships with Python, not written from memory, and the chapter says so in its sources.

The front matter tells an agent how to use the chapter. This is the eighth chapter's front matter, trimmed to the lines an agent reads:

```yaml
---
chapter: hebrew-style-fingerprint-baseline
audience: voice-miner agent (hebrew-book-producer), style-miner agent (academic-writer)
---
```

And this is the baseline block in the same chapter, trimmed to two of its metrics:

```json
{
  "corpus": "Hebrew academic + book-length non-fiction",
  "sentenceLevel": {
    "passiveVoiceFrequency": 0.19
  },
  "transitions": {
    "frequencyPerParagraph": 3.9
  }
}
```

Those baseline numbers are provisional. The chapter's own `provenance` field says they were taken from a demonstration JSON block in the academic plugin's style-miner documentation, as a first control until a full corpus is run, and that any field without a measured value stays null. I have not replaced them with measured values, so a "contrastive" score against this baseline is a comparison with a placeholder.

The chapter on AI markers rests on one claim that is not mine: it cites a study from the Tel Aviv University libraries in which AI detectors caught only 26% of English AI texts, and fewer in Hebrew. Because detectors miss most of it, the chapter encodes the patterns a trained editor notices and leaves the judgement to the editor. A typical entry is a throat-clearing opener such as "it is important to note that", written in Hebrew as:

> חשוב לציין ש...

## How the sync works

GitHub is the review surface and the audit trail; Trove is the runtime read interface. The agents already speak the Trove CLI, so they need no new SDK. The script, `scripts/sync-to-candlekeep.sh`, keeps the old CandleKeep name in its filename, but it calls the `trove` command and stops at once if that command is not on the path.

In order, a run does this. It builds the whole book in a temporary file: a banner first, then every `chapters/NN-*.md` file whole, each after a comment carrying its file name. The banner warns that edits made directly in the library will be overwritten on the next sync. The loop that adds the chapters is:

```bash
  for chapter in "${CHAPTERS_DIR}"/[0-9][0-9]-*.md; do
    [ -f "${chapter}" ] || continue
    echo
    echo "<!-- chapter: $(basename "${chapter}" .md) -->"
    echo
    cat "${chapter}"
    echo
    echo "---"
  done
```

Next, before anything is written, a small Python gate splits the body into pages and refuses to continue if a page is over Trove's limit of 20,000 bytes or the book is over 1,000 pages. Every top-level `# ` heading starts a page, and a `# ` line inside a code fence does not. That is why the anti-AI chapter and the citation chapter, which are longer than one page, each carry two top-level headings and become two pages each.

Then the script writes. When `scripts/.candlekeep-item-id` exists (it is untracked), the script reads the stored id and the book's current version from `trove items history`, and updates that same book with `trove items put` and `--expect-version`, so a second writer cannot be overwritten by accident. On the first run, when there is no id file, it creates the book with `trove items import` under the title "Hebrew Linguistic Reference" and records the new id. Two environment variables change the behaviour: `DRY_RUN=1` builds and checks the body and writes nothing, and `FIXES` lists reader requests to close when the write lands.

## How the two plugins read it

`hebrew-book-producer` fetches the book at session start through a loader script, `load-candlekeep-guide.sh`, which holds the book's id and calls the `ck` command, the old name of the Trove CLI. If `ck` is missing, the loader says so and the plugin goes on without the reference. The skills that touch language each name the chapter they use.

`academic-writer` looks the book up by its exact title, not by an id, because an id can change if the book is ever recreated. This is the block from its init skill. It runs only when the target language is Hebrew and Trove is on, and it needs `jq`:

```bash
mkdir -p .ctx
BASELINE_TITLE="Hebrew Linguistic Reference"
BASELINE_ID=$(trove items list --json 2>/dev/null | jq -r --arg t "$BASELINE_TITLE" '[.[] | select(.title == $t)] | if length == 1 then .[0].id elif length > 1 then (sort_by(.id) | .[0].id) else empty end')
if [ -n "$BASELINE_ID" ]; then
  trove items get "$BASELINE_ID" > .ctx/hebrew-linguistic-reference.md
else
  echo "Could not find Trove item titled '$BASELINE_TITLE' by exact title match — continuing without a contrastive baseline (non-fatal)."
  echo "If you want contrastive scoring, search Trove manually (trove items list --json | jq) and rename the item to match exactly, or re-run init after adding it."
fi
```

The style extractor then picks the baseline by content, not by heading. In `style_contrastive.py` it takes the first JSON block that parses and carries at least one of the contrastive metrics, and if none qualifies it falls back to the first parseable block and prints a warning. Identifying data by what it contains, and warning on a fallback, are the two habits this repository taught me; both are now code in the consumer.

## What is checked and working

I re-ran everything that is cheap and safe, from a read-only clone of the repository at its latest commit.

**The sync script is valid shell.** `bash -n` on it returned no errors.

**A dry run builds the book and passes the size gate.** With `DRY_RUN=1` the script reported a combined body of 162917 chars across 9 chapters and a largest page of 18894 bytes, under the limit, and it wrote nothing.

**Every JSON block parses.** I extracted the fenced JSON from each chapter and parsed it: eight blocks in eight chapters, all valid. The ninth chapter has none.

**The book in my library matches the repository.** I read the book's pages, read-only. It has 12 pages, the same count as the dry run, and every one of the nine chapter comments appears exactly once, from `01-academy-decisions` to `09-nikud-vs-teamim-unicode`. Searching the library listing for the exact title returns one book.

**The lookup by title fails today, and I know why.** `trove items list --json` now wraps the list in an object under `items`. The filter in the academic plugin's init block starts from `.[]`, which expects a bare array. Run against the saved listing, the `.[]` filter fails with `Cannot index array with string "title"`, while the same filter starting from `.items[]` finds one book. The init block therefore comes back with an empty id, takes its non-fatal branch, and continues without a baseline. I checked the filter against the saved listing and the file on the plugin's main branch; I have not run the whole init skill.

The repository itself has no test suite. What I could verify are the sync script's dry run and the parse of the JSON blocks, listed above; nothing checks the content of the chapters.

## What is not working, or not proven

The title lookup in `academic-writer` is broken until its filter reads `.items[]`. That is a change in a different repository, which I have not made, so the contrastive baseline is not reaching the extractor from a normal init today.

I have no measurement of whether the book improves either plugin's output. The test that would settle it is the same drafts through each plugin with the book and without it, and I have not run it. The chapters are guidance and tables I wrote from the sources above; nobody has measured their accuracy against a real corpus. The style baseline is the weakest part, because its numbers are placeholders.

Per-chapter reads do not work under the current CLI. `trove items read` takes pages, not chapters, and the book is split into pages by top-level heading, not by chapter. To read one chapter you read its page or pages, or search the combined body for the comment line, for example `<!-- chapter: 04-anti-ai-markers -->`. The producer plugin caches the whole book instead of cutting out a chapter.

The repository's own records lag its files. The README lists eight chapters and omits the ninth, still describes the book as a CandleKeep item, and mentions a `.github/workflows/sync.yml` workflow that the repository does not contain, as does the changelog. The sync runs by hand. Where the records and the files disagree, I trust the files. Eight of the nine chapters still carry the review date of the first release, and only the ninth has been reviewed since.

The AI-markers chapter's central statistic is a claim from a source I cite, not something I measured.

## Do I use it

Only passively. Nothing reads the book on purpose in my daily work, and I have not maintained the older chapters. It sits in my library and feeds the two plugins when they run. The producer plugin loads it at session start whenever the `ck` command is available. The academic plugin does not load it at the moment, because of the lookup problem above. I would not call this a working dependency until the lookup is fixed and one of the two measurements is done.

## Use it yourself

The simplest path needs no plugin. The repository is public under the MIT license: clone it from GitHub and read the chapters, which are plain Hebrew Markdown. Each JSON block can be lifted into your own tools.

To use them through the plugins, install the producer inside a Claude Code session:

```prompt
/plugin marketplace add yodem/hebrew-book-producer
/plugin install hebrew-book-producer@hebrew-book-producer
```

Install academic-writer from a terminal:

```bash
claude plugin marketplace add yodem/academic-writer
claude plugin install academic-writer@yodem
```

Both plugins need the Trove CLI. The init skill of academic-writer installs it with the first line below, and you sign in yourself in the browser with the second:

```bash
curl -fsSL https://heytrove.ai/install.sh | sh
trove login
```

To build your own copy of the book, sign in to Trove, clone the repository and run the sync script from its root. It needs the `trove` command and Python, and it creates a book titled "Hebrew Linguistic Reference" in your library on the first run. Run it first with `DRY_RUN=1` to see the size check.

```bash
bash scripts/sync-to-candlekeep.sh
```

The pattern carries over to any language. Build one book from numbered chapter files, update it by a stored id with a version check, let every reader find it by exact title, and make the consumer check that what it fetched is what it meant to read.
