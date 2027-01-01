---
mode: developer
type: project
title: "maagarim-reader"
summary: "A Cowork plugin that checks Mishnah, Tosefta and Talmud quotes in a Word file against the manuscript transcriptions in Maagarim, built for a lecturer who does not code. How a check works, the lookup limits and tests that keep the rules in place, what I re-ran, what is unproven, and how to install and run it."
category: tools
tags: [talmud, word, citations, niqqud, plugin, hebrew]
lang: en
status: published
outcome: shipped
publishedAt: "2026-08-27"
createdAt: "2026-08-27"
updatedAt: "2026-11-04"
comments: false
sample: false
image: {"src": "/media/maagarim-reader/cover.webp", "alt": "A printed page lying beside an old manuscript page, a magnifying glass over a line that matches in both, and a few small correction marks in the margin of the printed page", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): maagarim-reader\nCentral idea: Checks verbatim Mishnah, Tosefta and Talmud quotations in a document against the manuscript witnesses.\nShow this one concrete image from the text: a printed page laid beside an old handwritten manuscript leaf, a magnifying glass over a matching line on both, and a few small correction marks in the printed page's margin\nWhy this image (the sentence or idea it illustrates): a quotation from the Mishnah or Talmud must match the manuscripts, not only the printed edition\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
source: { kind: manual, ref: "GH yodem/maagarim-reader at fa1264b (README, COWORK.md, skills/*/SKILL.md, references/, scripts/, tests/, examples/evals.md)", note: "Current state, checked 2026-11-04 on a fresh clone: ./scripts/validate.sh 41 passed; maagarim_links.py and compare_quote_span.py outputs reproduced; claude plugin validate passes with one warning. Not re-run: any Chrome or Cowork lookup, Word annotation of a new article, the feedback email, the eval scenarios." }
---

`maagarim-reader` is a plugin for Claude Cowork (and Claude Code) that checks Mishnah, Tosefta and Talmud quotations in a Word file against the manuscript transcriptions in [Maagarim](https://maagarim.hebrew-academy.org.il), the Academy of the Hebrew Language's corpus of historical Hebrew texts. I built it for a lecturer who works in Word, not a terminal. She uploads her article and asks in plain words, and gets her own `.docx` back: every difference from the manuscript is a tracked change she can accept or reject, and every checked quote has a short Hebrew comment beside it. Word shows both under Review, All Markup.

```prompt
Check all Mishnah and Talmud quotes in `my-article.docx` against Maagarim…
```

This page describes the plugin as it is now, what I re-ran, and what is still unproven. It also keeps the method, because it fits any agent that checks quotes against a source.

## Why a manuscript, not a printed edition

In this field a quote has to follow the wording of the manuscripts, not the printed edition, and checking each one by hand in Maagarim is slow. A quote can differ by one word. One of the test cases in the repo is a line from the Babylonian Talmud with a doubled word, "hen hen ha-devarim", where the manuscript reads "hen ha-devarim", one word shorter. An agent that searched three words of that line would report a match, and only a comparison of the whole quote shows the difference.

## How a check works

**It finds the file and lists every quote first.** A script finds the newest uploaded `.docx` in the workspace, because Cowork shows a Hebrew file name as underscores and a guessed path finds nothing. Another script then lists every verbatim quote in the file, numbered, before any lookup. The agent tells the user the total and works through the list in order. Tanakh quotations, ketubah formulas and paraphrases are out of scope.

```bash
python3 scripts/find_uploaded_docx.py --root .
python3 scripts/list_docx_quotes.py --input <path>.docx
python3 scripts/list_docx_quotes.py --input <path>.docx --json
```

**It opens a direct link, not a search.** Maagarim has no connector, so the agent drives the site through Claude in Chrome, an extension that lets Claude read pages in your own browser. A free-text search over the whole corpus (a link with `?query=`) makes the server fail with an Oracle memory error. Most link styles also do not land where you expect: a link with `?mishibbur=` alone opens Berakhot, and adding `page=` often bounces to the homepage. Only `?misyzira=` or `?mishibbur=` together with `mm15=` lands on the passage. The `mm15` value picks the place: tractate, chapter and unit for the Mishnah and Tosefta, page and side for the Bavli. A script prints such a link without opening anything:

```bash
python3 scripts/maagarim_links.py bavli-daf --daf 11 --amud 1 --id 80001
python3 scripts/maagarim_links.py mishnah-unit --tractate 001 --chapter 1 --unit 3
```

On a fresh clone these print a link to the first side of daf eleven of Berakhot in the Oxford manuscript and one to the third unit of the first chapter of Mishnah Berakhot in the Kaufmann manuscript:

```text
https://maagarim.hebrew-academy.org.il/Pages/PMain.aspx?mishibbur=80001&mm15=000000000000001101
https://maagarim.hebrew-academy.org.il/Pages/PMain.aspx?misyzira=31000&mm15=000001001030%2000
```

**It uses a default witness for each corpus.** A witness is the manuscript text a quote is compared against, and the defaults are the first hit in the site's compositions list: the Kaufmann manuscript for the Mishnah, the Wien manuscript for the Tosefta, the Oxford Bodleian manuscript for Bavli Berakhot and the Vatican manuscript for Bavli Ketubot. The full table, with the manuscript numbers, is in `references/witnesses.md`.

**It loads the full quoted span and compares all of it.** The agent confirms which manuscript is showing and loads the whole quoted block. A hit on a few words only finds the place; it does not verify the quote. A script compares the full quote from the article with the full witness text, after stripping editorial brackets, and uses only Python's standard library:

```bash
python3 scripts/compare_quote_span.py --doc "<full quote from article>" --witness "<full witness text>"
```

For the doubled-word pair from the tests it printed one line. The comparison ignores spaces, so the extra word shows as the two letters where the doubled words meet, written as stored:

```text
delete: doc='ןה' witness=''
```

When the two texts agree it prints `match`. Any other line is a difference, and every difference in that quote becomes a tracked change, not only the first.

**Every quote gets an outcome.** A tracked change, a "matches" comment, or a "not checked" comment. Silence would mean "forgot", not "matches", so a quote is never left without a comment. The Jerusalem Talmud has no reliable chapter and halakha address in most tractates, so for the Yerushalmi the skill only comments, with a link, and never proposes wording it did not load.

**Limits are numbers.** The skill allows at most two lookups per quote: one direct link and one retry. After that the quote gets a comment saying it was not checked, and the agent moves on. It starts writing comments and tracked changes after the first 3 verified quotes, gives a progress update every five quotes or five minutes, and spends at most 10 minutes before a partial file exists. It is forbidden to ask another model to summarize a Maagarim page, because a summary can report wording the page does not have.

## The parts

The plugin has three skills. `maagarim-reader` is the one above. `tanakh-nikud` adds vowel points without cantillation marks to Bible quotations, looking each one up in Sefaria's "Tanach with Nikkud" text and writing the result as tracked changes. `feedback` is for the non-technical user: it asks three plain questions in Hebrew (which file, what she expected, what happened) and files a structured failure report for her, so she never runs a failure code herself.

The failure report comes from `scripts/report_skill_failure.py`, with a code such as `NO_BROWSER` when no browser was available or `QUOTE_BUDGET` when lookups ran out. The mail is sent over SMTP settings from environment variables to the maintainer's address by default; leave out `--send` or set your own recipient if you run it. The skill tells the agent to keep technical words away from the user, who is described as not technical.

Two reference scripts annotate whole articles with a hardcoded quote map, one for an article on tractate Ketubot and one for tractate Hagigah. They are for the reference runs, not for an arbitrary document, which is the skill's job in the browser.

## What is checked and working

I cloned the repo to a scratch directory and ran what needs no browser and no account.

**The test suite passes.** `./scripts/validate.sh`, a wrapper around `python3 -m pytest tests/ -q`, printed `41 passed`. The tests include contract tests that read the skill text and fail if a rule disappears, such as the ban on fetch-and-summarize, the lookup budget, the inventory and the ban on silent skips, and tests of the compare script built from real differences found on Cowork runs. They show the rules are still written down and the compare script catches known differences. They do not show that an agent in Cowork follows the rules on a new article.

```bash
pip install -r requirements.txt   # once
./scripts/validate.sh
```

**The helper scripts print what the skill says.** The two link commands and the compare command above printed exactly the output shown, and the compare script printed `match` for two identical quotes.

**The plugin validates.** `claude plugin validate` passed with one warning: the README has no line that installs `maagarim-reader` from a marketplace.

## What is not working, or not proven

**No measured accuracy.** I have no accuracy, timing or count of false alarms from a real session, and no record of a complete run from start to end on a full article by anyone.

**The browser work was not re-run.** It needs Claude in Chrome, a Cowork account and a real article, so I did not run the lookups, the Word annotation of a new file, or the feedback email.

**One eval scenario is out of date.** `examples/evals.md` describes 5 scenarios. The first still expects a working `?query=` link, which the troubleshooting file says causes the server error. The automatic check on the Ketubot reference run needs an article that is not in the repo.

**The Yerushalmi is comment-only.** There is no reliable address for most tractates, so the plugin does not compare its wording.

**The reference scripts cover one article each,** a Ketubot article and a Hagigah article, and fail to generalise by design.

## Do I use it

I would call it parked. I built it for colleagues, not for my own writing. I have no record of a run since the release that added the full quote inventory, by me or anyone else, and I cannot show that it is in use today. The repo is public and not archived, and its tests pass. What counts against it is that no run on an article the tool has not seen is on record, no numbers from any run, and a bundled annotation script that is tied to one article.

## Install it

The plugin is built for Claude Cowork, with Claude in Chrome installed and connected in your Chrome. In an organization, Cowork and Skills must be enabled for the org. In Cowork, go to Customize, Plugins, Add marketplace, enter `yodem/maagarim-reader`, and install `maagarim-reader`. Use Update later to pull new commits.

If the marketplace sync fails, clone the repo from GitHub, zip the folder and upload it under Customize, Plugins instead. `<parent-folder>` is the folder that holds your copy of the repo:

```bash
cd <parent-folder>
zip -r maagarim-reader.zip maagarim-reader -x "*.docx"
```

For Cursor, the README says to copy each `skills/<name>/SKILL.md` into `.cursor/skills/`. To check the plugin before sharing it, run this from the repo folder:

```bash
claude plugin validate
```

## Run it

Upload your `.docx` to the Cowork workspace and start with a prompt from `COWORK.md`. The manuscript prompt ends with an ellipsis; send it as it is, or replace it with anything you want to add. For vowel points on Bible quotes:

```prompt
Add nikud without te'amim to all Bible quotes in `my-article.docx` using Sefaria.
```

When a check does not end the way you expected, this Hebrew prompt starts the feedback skill. In English (the Hebrew addresses the user in the feminine, as the skill does): "Use feedback; the check on my file didn't end as I expected."

```prompt
השתמשי ב-feedback — הבדיקה על הקובץ שלי לא הסתיימה כמו שציפיתי.
```

Open the result in Word under Review, All Markup. To run the Word scripts yourself, work from the cloned folder; they need `python-docx` and `lxml`. For Bible pointing, do a dry run first, because the real run overwrites the same file, with a backup beside it:

```bash
python3 scripts/nikud_tanakh_docx.py --input path/to/article.docx --dry-run
python3 scripts/nikud_tanakh_docx.py --input path/to/article.docx
```

If you want the same method for another source site, the order that worked is this. Map the site first and write down which link formats load a passage. List every quote before checking any, and end each with an outcome. Give the agent lookup limits as numbers. Forbid summaries of the source page and compare the full quote with a script. Then write tests that read the skill file and fail if a rule is removed.
