---
mode: developer
type: project
title: "מדד הקוראים של Trove"
summary: "A local benchmark of which model should do the reading step of a Trove search, under a decision rule fixed before the first run. Gemini 3.8 Flash read well but cost 54% of Sonnet against a 50% bar, so Sonnet stays the reader. The harness, the re-run results, what is weak, and how to run it."
category: ai-workflow
tags: [experiments, retrieval, models, cost]
lang: en
status: draft
hidden: true
publishedAt: "2026-10-03"
updatedAt: "2026-11-04"
comments: false
sample: false
source: { kind: manual, ref: "Local repo ~/dev/trove-reader-bench at 13a07b9 (README, run.py, report.py, verify.py, bin/trove, prompts/, results.jsonl, tests); Trove PJ cmv2pmm3d0kyb0jl95737rxlv p27 (read-only); Trove plugin agents/item-reader.md and librarian.md in the newest cached version", note: "Current state, checked 2026-11-04: pytest 302 passed in 49.23 s (copy in a scratch folder, virtual environment); report.py --prompt-version v2 --no-smoke reproduces the stored table and prints KEEP A; --prompt-version v1 prints ADOPT C; newest cached Trove plugin item-reader declares model sonnet, librarian haiku; prompt copies differ from the shipped agents. Local repo with no remote: no link. Nothing in the benchmark was re-run against a live model." }
image: {"src": "/media/trove-reader-benchmark/cover.webp", "alt": "Four different pairs of reading glasses in a row on one open book, one pair set slightly aside on a teal label, and a ruler along the top of the page", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): מדד הקוראים של Trove\nCentral idea: A benchmark of which model should do the expensive reading step of a library search, with a decision rule fixed in advance; the result was to stay with Sonnet.\nShow this one concrete image from the text: four different pairs of reading glasses laid in a row on one open book, one pair set slightly apart on a small teal tag, a ruler lying along the top of the page\nWhy this image (the sentence or idea it illustrates): only the reader changes: four models read the same reading list, and the decision was to stay with Sonnet\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

The reading step of a Trove search costs almost all of its tokens, so I built a harness to ask which model should do that reading. Trove is my library of books that agents read and cite by page. A librarian agent picks the pages for a question and reader agents quote them. This benchmark holds the librarian fixed, gives every candidate reader the same reading list, and scores each reader on what it costs and whether its quotes are real. Its conclusion is to keep Sonnet as the reader. The repository is local, with no public copy, so you cannot clone it; the code below is copied from it.

The one place to look at the result is the report, run from the repository:

```bash
python3 report.py
```

This page describes the benchmark as it is now: the question, the rule, the harness and its fences, the results I re-ran, what is weak, and whether the conclusion is still what I use. It is kept up to date rather than told as a history. The page is a draft.

## The result

Four readers were tried as the second step of the flow. Arm A is Sonnet, the baseline and what Trove's own reader agent uses. Arm B is Haiku. Arm C is Gemini 3.8 Flash, and arm D is GPT-6 Luna, which paraphrased instead of quoting on its only run and was left out of the later round. The decision rule was written into the README before any data existed, with the line "Do not edit the rule after seeing data": adopt the cheapest non-baseline arm that, against Sonnet on the same questions, is within 3 points on verified quotes, covers at least 90% of the pages Sonnet covers, makes no more forbidden claims, and costs at most 50% of Sonnet.

The latest round has five questions, three in English and two in Hebrew, and reading lists saved once and replayed to every arm. The means per arm, as `report.py --prompt-version v2 --no-smoke` prints them today:

| Reader | Verified | Cited correct | Uncited | Coverage | Cost vs Sonnet |
|---|---|---|---|---|---|
| A Sonnet | 56.3% | 99.0% | 43.1% | 72.9% | 1.00x |
| B Haiku | 67.7% | 87.8% | 22.3% | 80.0% | 0.67x |
| C Gemini 3.8 Flash | 72.6% | 98.4% | 25.8% | 91.0% | 0.54x |

Gemini beats Sonnet on verified rate, coverage and forbidden claims, and sits within a point of it on the accuracy of the quotes it cites. It misses only the cost bar, at 54% of Sonnet's cost against a limit of 50%. Haiku misses the same bar at 67%. The report ends with its verdict line:

```text
VERDICT: KEEP A (Sonnet readers): no arm met all four conditions.
```

On the earlier prompt version the same rule said the opposite. Gemini passed all four conditions at 49% of Sonnet's cost and the report printed an adopt verdict. I did not switch, because that version of the prompt let Sonnet's correct quotes fail the check for a missing citation, so the score was measuring my citation format, not reading. The next version added one rule for every arm alike: a quote without its citation is discarded. The rule and its thresholds stayed fixed; only the input changed. After that change, Sonnet's uncited quotes on the research question fell from 38 of 69 quotes to 12 of 64 quotes.

## How it works

**The librarian runs once.** Trove's own librarian prompt runs on Haiku, once per question, and the harness saves its answer as `cache/<qid>/reading-list.md`. Every reader arm reads that same file. Haiku's output varies from run to run, so replaying one saved list is what makes the comparison about the reader and not the librarian. Each row of results records a hash of the list it read, so arms that read different lists cannot be mixed.

**The readers use Trove's prompts.** The stage prompts are the bodies of the Trove plugin's librarian and item-reader agents, copied word for word without their front matter, so the test sees Trove's real behaviour. Two short notes are added to the user message, identical for every arm. The reader note asks for a location after every quote, because Trove's reader prompt asks only for title and page. This is the version every arm gets:

```prompt
Benchmark harness note (identical for every reader; follow it in addition to your instructions):

- After EVERY direct quotation, append its exact location as `[<book id>:<page>]`, where `<page>` is the 1-based page number shown in the `── Page N ──` header the text appeared under, in addition to the usual `— *Title*, Page X`. Example: `> "exact words from the page" — *Title*, Page 3 [cmabc123...:3]`.
- Every quote must end with its citation `[<id>:<page>]`. A quote without one is discarded and counts against you. If you cannot cite a quote, do not include it.
- Quote verbatim, copying characters exactly. Never quote a page you did not read, and never quote second-hand.
- Read only the books and page ranges in the reading list below, and only through the `trove` command.
- Your final message is your report. Do not ask questions.
```

The librarian note keeps it off the marketplace and tells it to filter the library listing on the way out, because tool output is cut at about 2 KB. The filter prints one book per line with its id, page count and title:

```bash
trove items list --json --no-session | jq -r '.items[] | "\(.id)\t\(.pageCount)\t\(.title)"'
```

Each arm is an entry in a table in `run.py`. Arms A and B run through `claude -p`, Claude Code headless. Arms C and D run through Pi, a command-line coding agent that drives models from several providers:

```python
ARMS = {
    "A": {"engine": "claude", "alias": "sonnet", "billing": "subscription"},
    "B": {"engine": "claude", "alias": "haiku", "billing": "subscription"},
    "C": {"engine": "pi", "model": "google/gemini-3.8-flash", "billing": "api"},
    "D": {"engine": "pi", "model": "openai-codex/gpt-6-luna", "billing": "subscription"},
}
```

**The readers cannot write.** They work on my real library, so none of them may change it. The harness puts a shim named `bin/trove` first on the path of every process. It lets through a short list of read verbs, such as listing, reading, getting a table of contents and checking status, refuses everything else with exit code `3`, and answers two ledger verbs with a harmless no-op. The shim alone is not enough: the README records that without a guard a Claude process ran the real binary by its absolute path. So a command guard runs on every tool call, as a Claude Code PreToolUse hook and as a Pi extension. It allows one `trove` command, optionally piped into `jq`, `grep`, `head`, `tail`, `wc`, `sort`, `uniq`, `cut` or `tr`, and refuses anything else with a reason the model sees.

Claude runs with only local settings plus the hook, and nothing from my own profile reaches the run. These builders show every flag each engine gets:

```python
def claude_cmd(alias, system_prompt):
    return [claude_bin(), "-p", "--model", alias, "--output-format", "json",
            "--setting-sources", "local", "--strict-mcp-config", "--disable-slash-commands",
            "--settings", claude_settings_json(),
            "--tools", "Bash", "--allowedTools", ALLOWED_TOOLS,
            "--permission-mode", "dontAsk", "--no-session-persistence",
            "--max-budget-usd", PER_CALL_BUDGET_USD,
            "--system-prompt", system_prompt]


def pi_cmd(model, system_prompt):
    return ["pi", "-p", "--mode", "json", "--model", model, "--no-session",
            "--no-extensions", "-e", GUARD_TS, "--no-skills", "--no-context-files",
            "--no-prompt-templates", "--tools", "bash", "--approve",
            "--system-prompt", system_prompt]
```

Pi had one more leak: a global system-prompt addition from my own setup reached every Pi run, so each run folder gets an empty project-level override. Every result row records permission denials, shim calls, shim refusals and commands that did not start with `trove`.

**The score is the verified rate.** `verify.py` finds each quoted span and the `[<book id>:<page>]` citation after it, fetches the cited page through the shim, normalises both sides, and checks that the quote appears in the page. The normalisation covers dashes, quote marks, Hebrew vowel points and cantillation, inline HTML, markdown, whitespace and case. A quote with an ellipsis or a bracketed insertion is split into fragments and passes when every fragment is on one cited page. A quote without a citation counts as uncited, and uncited quotes count against the verified rate. Coverage is the share of pages a reader verified out of all the pages any reader verified for that question. Forbidden claims are sentences like "the source does not say X", which Trove's reader brief forbids.

**Prompts are versioned.** Prompt versions are tagged by hash in `prompts/VERSIONS.json`, the runner refuses an unregistered prompt, and the report compares one version at a time. The report applies the rule from constants in `report.py` and prints a pass or fail for each of the four conditions.

## What is checked and working

I re-ran what runs offline, on a copy of the repository in a scratch folder, so the original is untouched.

**The test suite passes.** It covers the shim, the guard, the verifier, the report and the output parsing, and it needs no network. I ran it with pytest in a throwaway virtual environment, not through `uvx`, and 302 tests passed in 49.23 seconds. The repository's own command is:

```bash
uvx pytest tests -q
```

**The report reproduces the stored results.** `report.py` reads `results.jsonl`, so running it spends nothing. With `--prompt-version v2 --no-smoke` it printed the table above and the keep-Sonnet verdict, and with `--prompt-version v1` it printed the adopt verdict described earlier. The numbers in this page come from those runs.

**The shipped reader is still Sonnet.** In the newest Trove plugin version on this machine, `agents/item-reader.md` declares `model: sonnet` and `agents/librarian.md` declares `model: haiku`, which is the pairing the benchmark started from. So the default behaviour of the flow is the benchmark's conclusion.

## What is not working, or not proven

The sample is small. The latest round has five questions, and several are drafts I wrote as placeholders rather than questions I care about. Gemini sits on the cost line: 49% of Sonnet's cost on one set of questions and 54% on another. A run of ten or more mixed Hebrew and English questions could move it either way.

I never wrote down why the thresholds are 3 points, 90% and 50%. Each is a trade: how much quote accuracy I would give up, how much of a library I would leave unread, and how large a saving justifies switching. Whether 50% is the right cost bar is still open.

The prompts the benchmark tested are copies from Trove plugin `1.34.0`, and the agents in the newest version on this machine, `1.45.3`, differ from them. I diffed the bodies of both agent files against the copies today and neither matches. So the conclusion is proven for the copied prompts and not re-run against the ones that ship now.

Sonnet still leaves a large share of its quotes uncited, 43.1% as a mean per question, and the mean is per question, so a two-quote lookup weighs as much as the research question. An uncited quote from a Sonnet reader is one I look up by hand or take on trust.

The harness tilts the comparison. Claude Code cuts tool output at about 2 KB, which hurts the Claude arms on books stored as one huge page, and Pi passes output whole. Pi also has no per-run budget cap, while each Claude call has a budget cap, so on Pi the page limit per question is the only brake. Luna was never measured: its prompt got paraphrase and a stricter quote-verbatim prompt is not written. Costs are list prices, since a subscription has no per-token bill.

## Do I still use the result

Yes, by default. I kept Sonnet readers as the rule said, and the Trove reader agent that ships is Sonnet. I have not run the reader comparison since the second round. The repository's most recent work is a different benchmark in the same folder, which compares reading Trove pages with pasting a whole book and with searching locally by grep. It is a pilot on three books and does not touch the reader decision.

What would restart this one is the open list: ten or more questions across Hebrew and English, a decision on the cost bar, a rerun against the reader prompt that ships now, and a stricter quote-verbatim prompt for Luna.

## Run it and build your own

There is no install section. The commands need Python, `uvx` from uv, `jq`, the Trove CLI signed in to your account, and the Claude CLI. Arms A and B need only `claude`; arm C needs Pi with a Gemini key and arm D needs Pi on a ChatGPT subscription. A research question can cost on the order of a million tokens per arm, so run lookups first and the research question one arm at a time.

Start with the smoke question. It is one page and costs a few cents. Run the librarian, read the list it saves under `cache/smoke/`, then run every arm and print the report:

```bash
python3 run.py librarian smoke
for a in A B C D; do python3 run.py read smoke --arm $a; done
python3 report.py
```

Then the pilot. Run the librarian per question, inspect each list, then the readers. Add D to the inner list to include Luna, and `--no-smoke` leaves the smoke question out of the verdict. In the last two lines `<qid>` is a question id and `<arm>` an arm letter: one re-checks an output quote by quote, the other re-scores after a change to `verify.py`:

```bash
for q in pilot-lookup pilot-focused pilot-research; do python3 run.py librarian $q; done
for q in pilot-lookup pilot-focused pilot-research; do
  for a in A B C; do python3 run.py read $q --arm $a; done
done
python3 report.py --no-smoke
python3 run.py verify <qid> --arm <arm> --details
python3 run.py rescore <qid>
```

To build the same test for another agent that retrieves sources and then reads them, take the parts in this order:

1. Write the rule first: conditions against your current model, with thresholds, before any run.
2. Freeze the noisy retrieval stage: run it once, save its output in a fixed format and hash it into every row.
3. Ask for a location after every quote, in a note every arm gets.
4. Fence the readers with a wrapper first on the path, a hook on tool calls and explicit flags for headless runs.
5. Verify and score: normalise both sides, check each quote against its cited source, and report the uncited share beside the main score.
