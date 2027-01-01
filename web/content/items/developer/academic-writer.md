---
mode: developer
type: project
title: "academic-writer"
summary: "A Claude Code plugin that takes a humanities researcher from a rough topic to a footnoted Word file in Hebrew or English, with citations checked against the sources they chose. How a run works, what I re-checked on the current code, what is not proven, and how to install and run it."
category: ai-enablement
tags: [claude-code, plugin, research, hebrew, academic-writer, citations]
lang: en
status: published
outcome: active
publishedAt: "2026-10-22"
createdAt: "2026-03-06"
updatedAt: "2026-11-04"
comments: false
source: { kind: manual, ref: "GH yodem/academic-writer at 283e0cc (README, CLAUDE.md, skills, thresholds.json, proofread.ts, evals, scripts/)", note: "Current state, checked 2026-11-04 on a fresh clone: pytest 1836 passed 1 skipped; plugin structure 31 tests OK; privacy gate clean; version-sync 8 locations agree; both typechecks clean; smoke script SMOKE PASS (with dev packages); aw CLI tests 407-408 of 409 (one symlink test fails on Node 24.4.1). Not re-run: proofread recall eval (needs Gemini key), Playwright dashboard tests." }
image: {"src": "/media/academic-writer/cover.webp", "alt": "A handwritten page with a column of footnotes at the bottom, a magnifying glass resting on one footnote, and beside it the open source book that the footnote cites", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): academic-writer\nCentral idea: A Claude Code plugin that takes a humanities researcher from a rough topic to a footnoted article, drafting in the writer's own style and checking every citation against the sources.\nShow this one concrete image from the text: a manuscript page with a column of footnote marks along its foot, a magnifying glass resting on one footnote, and beside the page the open source book that footnote cites\nWhy this image (the sentence or idea it illustrates): it checks every citation against the sources it cites\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

`academic-writer` is a Claude Code plugin (an add-on that gives Claude Code new skills) for humanities researchers. It takes you from a rough topic to a footnoted Word file in Hebrew or English: it reads the sources you choose, settles a thesis and an outline with you, drafts in your style, checks every citation against those sources, and folds your Word comments back into the text. The entry point is one command:

```prompt
/academic-writer:write
```

This page describes the tool as it is now, what I re-checked on its current code, and what is still unproven. It is kept up to date rather than told as a history.

## Why it exists

A chatbot asked for an academic article can invent an author, a title or a page number. The design rule is that every footnote traces back to a source you picked, and that any gate that can be an exit code is an exit code, not a model's opinion.

## How a write run works

`/academic-writer:write` has a conversation part, where you decide the argument, and a drafting part the plugin runs.

**It checks your voice first.** Code looks for your voice store before anything else. If there is none, you choose between building it with `/academic-writer:voice` or writing in a neutral scholarly voice for now. You then name the topic and the language, and pick the sources for this article from the ones you made available.

**You state the thesis, and approve every claim.** You give the thesis in your own words and the plugin records it exactly as written. It reads the chosen sources and keeps only passages whose quotations match the source word for word; only those passages may be quoted or cited. An architect agent proposes the sections, you approve each section's claim, and nothing is drafted until every claim is approved.

**Code drafts and gates the text.** The bundled `aw` tool drafts section by section, with the introduction and conclusion last. The model writes a placeholder where a quotation goes and code inserts the verified text, so a quotation is verbatim by construction. Gates reject a draft that cites a source not on your list, quotes text outside the verified passages, or breaks the paragraph and style limits kept in one file, `src/thresholds.json`.

**An auditor checks every citation.** A separate auditor agent checks each paragraph's citations against your sources. A failing paragraph is rewritten, up to three times; after that it is marked `[NEEDS REVIEW]` and named in the final report.

**You get a Word file, and your comments come back in.** The output is a `.docx` with real Word footnotes, Hebrew set in David and Latin text in Times New Roman, a cover page and a table-of-contents field. You mark it up in Word and run `/academic-writer:revise`, which reads your comments and tracked changes, groups them, asks you to confirm each group and writes a new file. With `--editor` it reads a professional editor's tracked changes instead.

## Proofreading

`/academic-writer:proofread` runs `aw proofread` on a Markdown or Word article and never touches the original. It has three passes: mechanical (typos and punctuation), language (wording and grammar) and editorial (a memo on clarity and flow), selectable with `--only`.

The mechanical pass runs in code first. A must-catch list (names and terms, banned style words, a Hebrew spell-check candidate list) is matched on whole words, allowing a Hebrew prefix, and leaves quotations, footnote definitions, the bibliography, tables, code and URLs alone. A verify step then asks of each proposed change whether to keep it; a change the checker refutes is not applied, but stays in `changes.json` and the report so you can review it. The output is a corrected copy, a report and a memo:

```prompt
/academic-writer:proofread
```

A Word file is converted with `pandoc` first, which setup does not install.

## The parts

**Skills.** 27 skills ship in the plugin. Besides `write`, `revise` and `proofread`, the commands are `intro`, `setup`, `init`, `voice`, `learn`, `edit`, `edit-section`, `review`, `research`, `ideate`, `present`, `ingest`, `ingest-book`, `ocr`, `library-eval`, `update-tools`, `update-field`, `health`, `help`, `watch`, and, for coursework, `courses`, `dashboard`, `lesson-notes` and `kotar-fetch`.

**The `aw` tool.** A command-line tool bundled with the plugin. Every drafting, evidence-extraction, synthesis, editing, proofreading, OCR and voice-analysis step it runs is sent to Gemini, while Claude runs the conversation and the citation check. It runs from Bash, so a long model call is not cut off by the MCP client's timeout. Two agents sit beside it: the architect for the outline and the auditor for the citation gate.

**Libraries.** Your books are read from Trove by default. PageIndex is an optional second library, installed on request as a helper in the plugin's data folder, and `/academic-writer:library-eval` lets you compare the two blind on your own article. Every lookup is logged on your computer in `.academic-helper/retrieval.jsonl`.

**OCR.** Each scanned page goes to the cheapest reader that matched Gemini in the plugin's own test: free local readers when two of them agree, then Claude, then Gemini for pages Claude refuses (the vocalized Bible) and pages under 100 dpi, if a Gemini key is set. Hooks stay silent in any folder without `.academic-helper/profile.md`.

## What is checked and working

I re-ran the repo's own cheap checks on a fresh clone, with its dev requirements installed in a virtual environment. Nothing below needs a key or costs money.

**The Python suite passes.** `python3 -m pytest -q tests` ended with 1836 tests passed and 1 skipped. The structure tests (`python3 tests/test_plugin_structure.py`) ran 31 tests, all OK. The privacy gate (`bash scripts/check-no-private-refs.sh`) found no personal identifiers in shipped or published paths, and `python3 scripts/version-sync.py --check` reported that all 8 locations agree. `npm run typecheck` and `npm run typecheck:cli` printed no errors.

**The built plugin passes its smoke script.** `bash scripts/smoke-built-plugin.sh` ended with `SMOKE PASS`, including `claude plugin validate`. It needs the Python dev packages on the path; with only the system Python it fails on a missing `pytest` and `docx`.

**The `aw` tests mostly pass.** `npm run test:cli` passed 407 tests of 409 on one run and 408 tests on another. The failing test is "uninstall and install refuse a pageindex folder … that is a symbolic link", which errors with `ERR_FS_EISDIR` from `rmSync` on the recent Node release I ran.

From a clone:

```bash
(cd src/cli && npm ci)
npm run build
npm run test:cli
python3 -m pytest -q tests
python3 tests/test_plugin_structure.py
bash scripts/check-no-private-refs.sh
python3 scripts/version-sync.py --check
bash scripts/smoke-built-plugin.sh
```

The pytest run took about six minutes here, longer than the quick checks.

## What is not working, or not proven

**The symbolic-link test fails on my Node.** I did not check whether it passes on the Node version CI uses.

**A rebuild changes committed files.** After `npm run build` in my clone, `git status` showed 3 files under `plugins/academic-writer/hooks/dist/` modified, so the committed hook bundle is not byte-reproducible on my machine.

**The proofread recall eval was not re-run.** `bash scripts/smoke-built-plugin.sh --live` and the grader need a Gemini key and cost money. The grader's targets are 0.98 for names and terms, 0.98 for style words and 0.85 for typos. In the last run I recorded, typos scored 0.77 against a 0.85 target, so Gemini Flash still misses real-word swaps such as `אם` for `עם`. That score is not re-measured. The editorial pass does not reproduce from run to run, so it stays out of CI.

**No full end-to-end measurement.** I have not measured a full `/academic-writer:write` run on a real paper for tokens, time or paragraphs left for review, and I did not run the Playwright dashboard tests, which need browsers installed.

**Text goes to Google.** Anything `aw` sends to Gemini leaves your computer, and Google's free tier may use it, so use a paid key for unpublished work. Without a key, planning and review work, but writing, research, proofreading and OCR do not.

## Do I use it

Yes, I still write with it, and it grows with my own coursework and corrections. I am its only documented user, and it has not been measured end to end on a full paper.

## Install it

You need a Claude plan that includes Claude Code, a Gemini API key from your own Google account (the free tier is enough), and Word or a compatible program. Install Claude Code, then open it in your research folder, not your home folder:

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

Type these lines in its prompt box one at a time:

```prompt
/plugin marketplace add yodem/academic-writer
/plugin install academic-writer@yodem
```

Or from a terminal:

```bash
claude plugin marketplace add yodem/academic-writer
claude plugin install academic-writer@yodem
```

Type `/exit`, start `claude` again, and check `/plugin` for academic-writer under Installed. Store the Gemini key through `/plugin`, Installed, academic-writer, Configure, in the `google_api_key` field, or as the `GOOGLE_API_KEY` environment variable. Never paste it into the chat. A new session picks it up.

## Run it

Run these one at a time. Setup is a short conversation; init builds your profile from 5 to 10 of your published articles that you copy into the `past-articles` folder first.

```prompt
/academic-writer:intro
/academic-writer:setup
/academic-writer:init
/academic-writer:write
```

Before you submit, run `/academic-writer:proofread` and `/academic-writer:review`. After you mark up the Word file, run `/academic-writer:revise`. If something is missing, start with this:

```prompt
/academic-writer:health
```

To update, run both lines and restart Claude Code. To uninstall without losing your voice data, use the second block:

```bash
claude plugin marketplace update yodem
claude plugin update academic-writer@yodem
```

```bash
claude plugin uninstall academic-writer@yodem --keep-data
```

To run the proofread recall eval yourself, with a Gemini key, open Claude Code in the repo's `evals/proofread-recall/` folder with the plugin installed and run the prompt below. Then grade the `proofed.md` it writes from the repo root; the grader prints a recall per class and exits non-zero if any class is under target:

```prompt
Run /academic-writer:proofread on fixture/article.md with --only mechanical.
```

```bash
python3 evals/graders/applied_recall.py <proofed.md> evals/proofread-recall/fixture/expected.json
```
