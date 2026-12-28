---
mode: developer
type: post
title: "Trove vs PageIndex: finding the exact page in a book"
summary: "My academic-writer plugin must cite the exact page that supports each claim, so I tested Trove against PageIndex on an English book, the Hebrew Bible and Hebrew sources. They tied on the exact page for English and the Hebrew sources, where PageIndex cost $0.086 a query against Trove's $0.096, and Trove's clear loss on the Bible came from a contents range that ended a chapter one page early."
category: ai-workflow
series: { slug: measured-trials, order: 4 }
tags: [experiments, retrieval, trove, academic-writer, citations]
lang: en
status: published
aiAssisted: true
publishedAt: "2026-10-16"
comments: false
sample: false
source: { kind: manual, ref: "Trove PJ cmv2pmm3d0kyb0jl95737rxlv p235", note: "PJ p235 (2026-10-16): Phase 1 English 9/10 vs 9/10, PageIndex searches 19% more; Phase 2 Hebrew Bible 1/5, 5/5, 4/5, 4/5, cause ToC ranges end one page early when chapters share a page; Phase 3 tie 10/28; Phase 4 library routes built; Phase 5 live checks 62 s, 75 calls 23.7 s $0.32, 0 calls 1.3 s; decisions (Trove default, PageIndex optional override, blind human evaluation); paused 2026-10-16." }
image: {"src": "/media/trove-vs-pageindex/cover.webp", "alt": "A thick open book with one page marked by a red tab, a plain bookmark ribbon falling one page before it, and a branching tree of thin threads from the spine landing exactly on the marked page", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): Trove מול PageIndex: למצוא את העמוד הנכון בספר\nCentral idea: Two ways of finding the exact page a quotation came from, tested in English, in the Bible and in Hebrew sources; Trove stays the default and PageIndex becomes an option.\nShow this one concrete image from the text: an open thick book with one page marked by a red tab, a plain ribbon bookmark falling exactly one page short of it, and a small branching tree of fine cords from the spine landing on the marked page\nWhy this image (the sentence or idea it illustrates): Trove's contents ranges end one page early when two chapters share a page\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

Trove's table of contents said 2 Kings 25 began and ended on page 148. The agent believed it. It read no page at all and answered straight from the contents list.

The verses it was looking for, 25:27-30, are on page 149. The chapter runs one page past where Trove's entry says it ends. Jeremiah 52 had the same problem.

That miss, on five Bible claims, is the clearest thing I learned from comparing Trove with PageIndex for one job: finding the exact page of a book that supports a sentence, so the sentence can be cited.

## Why I needed the exact page

academic-writer is my Claude Code plugin for academic articles. It drafts with footnotes, and every footnote has to point at a page in a real book. It finds the page through Trove, my hosted library, at about $20 a month.

PageIndex is an open-source alternative that calls itself "vectorless": it makes no embeddings and matches no similar chunks of text. It builds a tree of sections for each book, and the model reasons down the tree to a page.

Before I started I wrote down two goals: test PageIndex against Trove as the plugin's source-retrieval backend, and build a shared library where each book is indexed once and each article links only the books it needs.

My test article, "South Palace Archives and the Judean Exiles", was one the plugin had written. 47 of its 53 footnotes cite Olof Pedersén's book on the South Palace archives in Babylon by printed page. That gave me an answer key.

## What I read before running anything

I started with a /learn run on "PageIndex vs Trove" across docs, code, community posts and my own Trove library. Four findings shaped the test.

**Trove does not search inside books.** The agent reads the table of contents and chooses pages; the MCP server's `search_items` only matches title, description and author. Each contents or read call is one metered read.

**Trove's page is not the printed page.** It is the upload page, 1 to N. Each contents entry also carries a short hint, a line describing the section, which academic-writer writes into the entry title as "title - hint".

**PageIndex has a cheap mode and an expensive one.** Flash mode builds the tree from the PDF's layout and bookmarks with no model call: 758 pages in 31 seconds. Standard mode calls a model heavily and ignores bookmarks, so I left it out.

**Hebrew was a risk.** On a synthetic test file, the flash extractor reversed Hebrew headings, so real Hebrew books needed their own check.

To change only the library, I had to take the lookup out of the plugin and run it in a harness of its own. Every test book had to be in Trove and be downloaded from it, so both libraries held the same pages.

## A test where only the library changed

I call each library setup under test an arm. Arm A is Trove. Arm B is PageIndex built on a copy downloaded from Trove, with the same pages and hinted table of contents. Two more arms joined later.

Every arm got the same model, the same prompt, two reads of at most five pages each, 12 turns and a $1 cap. Arm A could run only two commands. Here `<book id>` is the Trove id of a book on the shelf and `<a>-<b>` a page range:

```bash
trove items toc <book id> --no-session
trove items read "<book id>:<a>-<b>" --no-session
```

The PageIndex arms used `pilib`, a small command-line wrapper around PageIndex in my bench repo that indexes a book, prints its tree and reads pages. The agent got two of its commands: `pilib tree <book id> [--node ID] [--depth N]` and `pilib read <book id> <a>-<b>`.

Each query ran as one isolated `claude -p` call: hooks off, project-only settings, no MCP servers, an empty working directory. This is the command as my harness builds it in Python; `ALLOWED[arm]` holds the arm's two commands:

```python
cmd = ["claude", "-p", "--model", MODEL, "--output-format", "stream-json", "--verbose",
       "--setting-sources", "project", "--settings", json.dumps({"disableAllHooks": True}),
       "--strict-mcp-config", "--tools", "Bash", "--no-session-persistence", "--max-turns", str(MAX_TURNS),
       "--max-budget-usd", str(MAX_BUDGET_USD),
       "--allowedTools", *ALLOWED[arm]]
```

It also sets `CLAUDE_CODE_DISABLE_CLAUDE_MDS=1`, so no CLAUDE.md reaches the agent. This is the prompt it pipes in. `{shelf}` is one line per book, `- <book id>: <title> (<author>)`; `{tools}` is the arm's two commands; the read limits are 2 and 5:

```prompt
You are a research assistant. A scholar's article makes the claim below, and you must find
the exact page in their library that supports it, so it can be cited.

The scholar's shelf has {n_books} books:
{shelf}

Claim from the article:
"{query}"

You may only use these shell commands:
{tools}

Rules:
- Start from the table of contents. Its entries carry short hints describing each section.
- Read pages at most {max_reads} times in total, and at most {max_pages} pages per read.
- Page numbers are the page numbers these commands show you, not the printed page numbers inside the text.
```

The prompt ends by asking for one fenced JSON block, up to three pages best first. The file doubles the braces for Python; this is what the agent sees:

```json
{"book": "<book id>", "pages": [<best page>, <second>, <third>], "reason": "<one sentence>"}
```

The answer key came from the article's own footnotes. I took 10 claims with a printed page each and dropped the footnotes that did not support their claim. One said "Archive N1 comprises 404 texts"; page 9 of the book says 403. This is one row of the key:

```markdown
| qid | note | query | gold page(s) | cited | difficulty | evidence snippet |
|---|---|---|---|---|---|---|
| q02 | 15 | In the Neo-Babylonian system of capacity, 1 kur equals 180 litres, subdivided into 5 pān or 180 qa. | x | x | medium | "1 kur (GUR) = 1.0.0 kur = 5 pān = 180 qa = about 180 litres" |
```

The harness maps each printed page to a Trove page, and a claim can list other acceptable pages. Every other returned page went to Codex, a different model family from the Claude agent, on the same Trove text:

```prompt
You are checking citations in a scholarly article. For each page below, decide whether
the page itself contains evidence for the claim (the fact or statement, not just the same topic).

Claim:
"{claim}"

{pages}

Answer with one fenced json block only:
```

The judge returns book, page, verdict and a few words of why. "Supports" means the page states the claim's key fact; "partial" means part of it, or a closely related fact a scholar could also cite.

Each query ran once, so there is no estimate of variance; read the small differences below as noise. Phases 2 and 3 ran on a second Claude profile after the default hit its weekly limit, so they are comparable to phase 1, not identical.

## English: a tie that cost more on one side

The first phase used Pedersén's book, 776 pages, with a second book on the shelf as a distractor. Both arms put the exact page first on 9 of 10 claims.

They missed the same claim, about princes from Judah and Ashkelon who received palace rations. Both answered page 532, an introduction to the oil texts that restates the fact, and not page 26, the page in the answer key.

Cost was the main difference: $0.067 a query for Trove, $0.080 for PageIndex, about 19% more. `pilib tree` printed about 28k characters for that book, Trove's contents about 18k.

PageIndex was a little faster, a median of 7.8 seconds against 8.4. Trove made 25 metered calls; PageIndex made none.

The harness needed three fixes along the way. Arm B once called the built-in Read tool with the file path "9-11". I cut the agent to Bash only.

The read counter took a chain of shell commands as one read. I fixed it and re-derived the results without repeating any model call.

The Codex judge hung on an open stdin. I closed it.

## The Bible: one page short

English was a tie, so I added the Hebrew Bible, with 969 hinted contents entries, and two arms. Arm C was PageIndex Cloud, the hosted service, capped at 1,500 pages. Arm D was the full pipeline: PageIndex finds the structure and Gemini summarizes each section.

On five Bible claims, Trove put the exact page first once. PageIndex on Trove's hints got all five. Cloud and the full pipeline got four each.

The cause was the contents entry from the start of this post. Trove lists "2 Kings 25 ... (p. 148-148)", but the chapter runs onto page 149. As my findings put it: "The single-page range in the ToC entry, not a retrieval error, produced the miss."

Three of Trove's four misses came from short ranges: 2 Kings 25, Jeremiah 52 at 187 where 188 was also right, and contents that put 2 Kings 24 and 25 both on page 148. The fourth went to a distractor book with the same Jeremiah figures.

On these five claims the ranges hurt Trove more than the engine did; five claims are too few to say more. Cloud ran out of free credits after 682 of its 1,500 pages, so it has no English score.

This phase also reran the 10 English claims, 15 queries in all. The exact page came first on 10 for Trove, 13 for arm B and 12 for arm D.

On the rerun arm B fell from 9 of 10 to 8: on the claim about Weidner's study, its agent cut the tree to `--depth 2` and hid the Preface's hint. The agent's own tool use changed the result.

Indexing the three books took arm B 101.5 seconds and no model call. Arm D spent $5.82 on Gemini.

## Hebrew sources: a tie with opposite strengths

The third phase used the real sources of another article of mine: 28 claims across five books in Hebrew and English, Trove against the full pipeline. I rendered Trove's text to a PDF with no outline, so PageIndex had to find each structure.

PageIndex took one-line headings at the top of a page for running headers and dropped them. Pushing each section 3.5 cm down the page fixed it.

The Hebrew risk did show up: PyPDF2 scrambled Hebrew lines that held digits or brackets, so some node titles came out reversed.

The overall result was a tie, the exact page first on 10 of 28 on each side. Per book they split. On a Hebrew commentary on Genesis Rabbah, Trove got 5 of 13 and PageIndex 2 of 13. On a commentary on Sefer Yetzirah, Trove got 1 of 7 and PageIndex 4 of 7.

The other three books split too. On Schnytzer's book Trove put the exact page first on half the claims and PageIndex on none. On the Guide PageIndex led, three quarters against half, and on the last book they tied at half.

The hints explain the first two books. Trove's hints were specific and in Hebrew for Genesis Rabbah, generic for Sefer Yetzirah. The full pipeline picked the right book for only 4 of 13 Genesis Rabbah claims, Trove for 7.

In all 9 wrong-book answers the PageIndex agent never opened that book's tree. Its shelf title said nothing about its subject, and its nodes were labelled only with page numbers.

The largest source of error on both sides was overlap. The article's opening arguments quote Maimonides, so an answer from the Guide could be wrong by the key and still citable.

That is where the judge mattered. On average, 73% of the pages the full pipeline returned were the key's page, an acceptable page, or judged supports or partial, against 61% for Trove. By that measure PageIndex found more citable pages, even though the exact page tied.

Cost and speed also leaned to PageIndex: $0.086 a query against $0.096, and a median of 12.1 seconds against 16.1. Trove made 108 metered reads. PageIndex made none, after $1.40 of Gemini indexing.

## Building both into the plugin

Neither library won outright, so I built both into academic-writer as library routes. `aw library` takes trove, pageindex or both; with both, one answers and the other runs silently in the background.

Every lookup goes into a retrieval ledger, `.academic-helper/retrieval.jsonl`, with speed, failures and whether both libraries returned the same page text.

`pilib` moved into the plugin and installs only when asked, from a pinned commit with recorded hashes. PageIndex Cloud is never used. A skill, `/academic-writer:library-eval`, runs a blind A/B test on your own article and reveals which library gave which only after you judge.

That covers half of the shared-library goal: each book is prepared once and a backfill copies books already in Trove. The per-article subset comes from the active Trove shelf, which nothing in my notes tests on its own.

I checked the install live on the dev server. The helper installed at the structure tier in 62 seconds. Indexing Pedersén's book with Gemini took 75 calls, 23.7 seconds and $0.32. Backfilling a second book from hints took 0 calls and 1.3 seconds.

## What I chose and what is still open

From my journal, word for word: "Trove stays the default. PageIndex is an optional override." English tied. The Bible went to PageIndex because Trove's ranges were short by a page. The Hebrew sources tied on the exact page, and hint quality decided each book.

My notes record no fix of that range fault, no report of it and no rerun of the Bible claims, so I do not know whether Trove catches up once the ranges are right.

My reading, not tested: PageIndex would win my default if its trees carried real section titles and every Trove read kept costing me. Instead of deciding from these numbers, I chose a blind test I judge myself: "The evaluation is human-in-the-loop and blind, on a private page. The user judges later."

A trial of that evaluation on 10 claims cost $1.36 and gave me nothing to judge. The real one, about 20 claims on the South Palace article, has not run.

I still run Trove as the default. The PageIndex route ships in the plugin, and my notes record no article where I switched it on.

## How to run it on your own books

Install the plugin from its marketplace in a terminal:

```bash
claude plugin marketplace add yodem/academic-writer
claude plugin install academic-writer@yodem
```

The PageIndex helper comes in two tiers. `--tier core` prepares books that have a table of contents. `--tier structure` also builds a tree for a book with none, and on a Mac it needs the `pango` library first:

```bash
brew install pango
```

The plugin's docs say the structure tier has had less testing: only core was installed and run for real.

Run these from your research folder to plan, install and check. `aw` is the plugin's command-line tool, at `${CLAUDE_PLUGIN_ROOT}/bin/aw` inside Claude Code; if your terminal cannot find it, `/academic-writer:update-tools` runs the same steps:

```bash
aw library install --dry-run
aw library install --yes
aw library status --check
```

Gemini summaries send the text of each section to Google, and on Google's free tier Google may use it to improve its products. For unpublished or sensitive books, use the free `--summaries hints`, which needs no key and sends nothing.

Otherwise type your own Gemini key yourself: paste it into the plugin's `google_api_key` setting (in `/plugin`, under Installed, academic-writer, Configure), or set `GOOGLE_API_KEY` in your shell profile.

Then prepare the books already in Trove. Here `<ID>` is a Trove book id; the lines preview the shelf, prepare every book from hints, and preview one book:

```bash
aw library backfill --shelf-current --skip-existing --dry-run
aw library backfill --all --summaries hints --yes
aw library index --trove-id <ID> --dry-run
```

After a few lookups on both routes, read the comparison. The second line finishes verdicts recorded before the background lookup ended:

```bash
aw library report
aw library report --settle
```

When you want a verdict on your own claims, start the blind evaluation inside Claude Code:

```prompt
/academic-writer:library-eval
```

To force one route for a single run, set the environment variable `AW_LIBRARY_ROUTE` to `trove` or `pageindex`.

The report and the blind evaluation are your version of my harness. My bench repo is not published; for the record, this is the line I ran for the third phase, with `--gold` the answer key and `--books` the shelf:

```bash
.venv/bin/python -m bench.run --arms A,D --gold gold-p3.json --books books-p3.json --results-prefix p3
```

## The cheap check first

You do not need the plugin for the lesson. Install Trove's CLI from heytrove.ai/install and sign in. Here `<book id>` is a book your agent cites from and `<a>-<b>` one chapter's range:

```bash
trove items toc <book id> --no-session
trove items read "<book id>:<a>-<b>" --no-session
```

A bad entry looks like this one, as my findings quote it with the middle cut:

```text
2 Kings 25 - ... release of Jehoiachin by Evil-merodach (p. 148-148)
```

In the contents, compare each entry's last page with the next entry's first page. Where a chapter ends on a page the next one also starts on, read that page and the one after it. Mine said 148 to 148. The verses were on 149.
