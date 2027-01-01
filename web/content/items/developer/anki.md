---
mode: developer
type: project
title: "anki"
summary: "A public repository that turns political philosophy readings into Anki flashcards through a pluggable provider (Gemini, the Claude CLI, or an offline mock), caches them as JSON, and pushes them through AnkiConnect. What runs, what I re-checked, what is paused or private, and how to install and run it."
category: tools
tags: [python, anki, learning]
lang: en
status: published
outcome: paused
publishedAt: "2026-10-22"
createdAt: "2026-01-11"
updatedAt: "2026-11-04"
comments: false
source: { kind: manual, ref: "GH yodem/anki, branch feat/bake-gemini-and-claude-skill at b96706f (main at 50dd05b is the first prototype); README, ARCHITECTURE.md, CLAUDE.md, .env.example, .claude/skills/generate-cards", note: "Current state, checked 2026-11-04 on a fresh clone: bun install ok; bun run check clean; bun test 41 pass 0 fail; mock dry run processed 9 files, 287 paragraphs, 371 cards, 0 added. Not re-run: Gemini and Claude providers, AnkiConnect writes, the generate-cards skill. The private course-anki-deck skill and plugin are not in the repo and were not checked." }
image: {"src": "/media/anki/cover.webp", "alt": "An open book whose pages lift one after another and stack beside it as a neat pile of index cards", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): anki\nCentral idea: Turns academic books into study material: the book is parsed into plain text, then into flashcards.\nShow this one concrete image from the text: an open book whose pages lift off one by one and settle beside it into a neat stack of blank flashcards\nWhy this image (the sentence or idea it illustrates): the book is parsed into plain Markdown and then into Anki flashcards\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

`anki` is a public repository, [yodem/anki](https://github.com/yodem/anki), that turns political philosophy readings into Anki flashcards. You put a reading in a text file, mark where each paragraph starts, and a script generates cards paragraph by paragraph, caches them as JSON, and only then pushes them into a running Anki. The entry point is one command:

```bash
bun run process
```

This page describes the repo as it is now. The runnable version is on the `feat/bake-gemini-and-claude-skill` branch; `main` still holds the first prototype, which needs a separate Gemini proxy that no longer exists. The study decks I built with this method for my courses are not in the repo, and I say below what that means.

## How it works

**A reading is a text file with two blocks.** A `[Meta]` block names the thinker, the work, an optional chapter and an optional domain. A `[Content]` block holds the paragraphs. A line of `---` starts a standard paragraph and `---+` starts a deep paragraph that asks for more cards. A `[[SUB_DECK - Name]]` line inside a paragraph sends that paragraph's cards to a named subdeck under the parent deck. The domain is inferred from the thinker if omitted, with Kant getting its own.

```text
[Meta]
thinker: אריסטו
work: פוליטיקה
chapter: ספר א
domain: political

[Content]
---
First paragraph text...

---+
This paragraph is in deep mode — generates more cards (3–6+).

---
[[SUB_DECK - Ethics]]
This paragraph's cards go into the "Ethics" subdeck.
```

**A provider writes the cards.** The generator sits behind a small `CardProvider` interface with three backends, chosen by `CARD_PROVIDER` or `--provider`. `gemini` is the default and calls the Google Gemini SDK directly, with a chat session per thinker and work. `claude` runs the headless `claude` CLI on your Claude subscription, one paragraph at a time, with no API key. `mock` is offline and deterministic, for tests and dry runs. Every card has a type (`Concept`, `Argument`, `Context` or `Contrast`), a front and back, a `context_logic` field, and tags that always include the type, the thinker, the work and the chapter.

**Cards are cached before they are pushed.** The script writes the generated cards to a `.cache` folder as JSON, then adds them through AnkiConnect, an Anki add-on that lets a script add notes to a running Anki. If Anki is closed or a call fails, the cards are already on disk. `--dry-run` generates and caches without touching Anki, and `retry-paragraphs.ts` regenerates chosen paragraph numbers of one file.

**A skill makes broad cards.** One card per paragraph covers each passage but not the whole argument. The in-repo skill `generate-cards` works at document scope instead and runs four passes: terminology, core arguments, main concepts and how they relate, and an outline. It grounds the cards in your Trove library first, writes to the cache by default, and pushes to Anki only after you confirm.

## What is checked and working

I cloned the branch into a scratch directory, ran `bun install`, and then ran what needs no key and no running Anki. Nothing below touched my own Anki collection, because the dry run never calls AnkiConnect.

**The tests and the typecheck pass.** `bun install` installed the dependencies, `bun run check` printed no errors, and `bun test` ran 41 tests across 3 files with no failing tests. The tests use the mock provider and temporary folders, so they run offline.

**A dry run of the whole pipeline works offline.** With the mock provider, `bun run process --provider mock --dry-run` processed all 9 files in `docs/`, found 287 paragraphs, generated 371 cards, added none to Anki, and reported no errors. The 9 files are Kant readings. The card count only shows that the pipeline runs end to end: the mock provider writes placeholder cards, not real ones.

```bash
bun run check
bun test
bun run process --provider mock --dry-run
```

## What is not working, or not proven

**The live paths were not re-run.** The Gemini provider needs a Google API key, the Claude provider needs the `claude` CLI signed in, and pushing cards needs Anki open with AnkiConnect. I did none of these today, so I cannot say what the real cards look like at this commit.

**`main` does not run.** It still calls a Gemini proxy on a local port that I retired, so use the feature branch.

**The skill's grounding is untested on the readings in the repo.** `generate-cards` consults Trove, and the repo's readings are Kant files; I did not run it today.

**The note type is not created for you.** The branch expects an Academic Philosophy note type in Anki with the fields `Front`, `Back`, `Context_Logic`, `Source_Snippet` and `Thinker_Work`. You make it in Anki yourself before the first real run.

**My course pipeline is not here.** I built the full course decks with a private skill, `course-anki-deck`, and a local plugin of the same name, with a `course.json` per course, a loader, an audit script and an exam-practice deck. Neither is public and neither is installed in my Claude Code settings, so I did not re-check them and this page makes no claim about their current behaviour. Nothing measures whether I remember more because of the decks: I have card counts, not retention.

## Do I use it

It is paused. I used this method on three courses (political philosophy, the Bible and the Ancient Near East, and Kohelet) and used those decks through the semester. I have not built a new course deck since, and I expect to use the existing ones again for exams. The decks I built from this repo's idea and the private pipeline taught me one habit that outlives the code: check a deck with a script, not by eye. Count cards per unit to find thin units, count the answer letters of any multiple-choice deck, export a backup with its review history before you cut anything, and fix small errors in place with AnkiConnect's `updateNoteFields` so review history stays.

## Install it

You need Anki desktop, open, with the AnkiConnect add-on on its default local port, which the scripts read from `ANKI_CONNECT_URL` if you need another. Clone the repo with `gh repo clone yodem/anki`, switch to the feature branch with `git checkout feat/bake-gemini-and-claude-skill`, and install the dependencies with `bun install`. Bun is the runtime, not Node, and the language is strict TypeScript, so run the typecheck before you trust a change.

Copy `.env.example` to `.env` and fill in what your provider needs. The default provider, Gemini, needs a Google API key in `GOOGLE_API_KEY` or `GEMINI_API_KEY`; type it only into that file, never into a chat. `--provider claude` uses the `claude` CLI on your subscription and `--provider mock` runs offline, and neither needs a key. `PARENT_DECK` sets the root deck and `DOCS_DIR` sets the folder of readings, `./docs` by default. `DRY_RUN=true` skips every AnkiConnect write, the same as the `--dry-run` flag. `CLAUDE_BIN` and `CLAUDE_MODEL` point the Claude provider at a specific binary or model, and `CLAUDE_TIMEOUT_MS` caps each call to it. A legacy `GEMINI_PROXY_URL` setting is kept for backward compatibility only, and the default Gemini provider does not use it. A dry run leaves the generated cards as JSON files in the `.cache` folder, which you can read before the real run. I did not check whether a later real run reuses those files, so expect it to generate the cards again.

## Run it

Put your readings in `docs/`, one text file each, in the format above. Then preview first and write to Anki only when the output looks right:

```bash
bun run process --dry-run
bun run process
```

To use your Claude subscription, or to run offline:

```bash
bun run process --provider claude
bun run process --provider mock --dry-run
```

To regenerate chosen paragraphs of one file by index:

```bash
bun run scripts/retry-paragraphs.ts "filename" 3 7 12
```

In a Claude Code session in that repo, the `generate-cards` skill makes the four broad passes. It triggers on phrases such as "generate cards" and stays in dry run until you confirm.
