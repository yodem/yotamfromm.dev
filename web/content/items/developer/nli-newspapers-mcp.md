---
mode: developer
type: project
title: "nli-newspapers-mcp"
summary: "An MCP server for the National Library of Israel's historical Jewish newspapers. The two catalogue tools work; the four tools that read newspaper content are blocked by Cloudflare and have never read a live page, and the project is paused. What it does, what is checked, what is not working, and how to install it."
category: tools
tags: [mcp, research, national-library, python]
lang: en
status: published
outcome: paused
publishedAt: "2026-05-13"
createdAt: "2026-05-11"
updatedAt: "2026-11-04"
comments: false
sample: false
source: { kind: manual, ref: "GH yodem/nli-newspapers-mcp at 73d2cf7 (README, CLAUDE.md, PROGRESS.md, pyproject.toml, src/, tests/)", note: "Current state, checked 2026-11-04: 20 tests pass offline with mcp 1.30.0 (7.56 s); with mcp 2.3.0 the server tests fail on list_tools (15 passed, 1 collection error); curl of the JPRESS site returns 403 with cf-mitigated challenge. Live API tools not re-run (needs an NLI key)." }
image: {"src": "/media/nli-newspapers-mcp/cover.webp", "alt": "A tall stack of old folded newspapers tied with string, with two cords running from it into a small wooden junction box with six short plugs", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): nli-newspapers-mcp\nCentral idea: An MCP server that lets a research agent search and read the National Library's historical Jewish press archive, joining a catalogue API and a protected full-text system into six tools.\nShow this one concrete image from the text: a tall stack of folded old newspapers tied with string, two cords running from it into one small wooden junction box with six short plugs\nWhy this image (the sentence or idea it illustrates): an archive of over five million newspaper pages on two separate systems, joined into six tools\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

`nli-newspapers-mcp` is an MCP (Model Context Protocol) server, a small program that gives an agent like Claude Code new tools, for the National Library of Israel's historical Jewish newspapers: more than five million pages, in 25 languages, across 240 years, according to the repository's README. Claude Code starts it as a local process and talks to it over stdio, its standard input and output.

It is half working and paused. The two tools that search the library's catalogue work; the four that read newspaper content run into Cloudflare, and I have never seen them read a live page.

This page describes the tool as it is now. It is kept up to date rather than told as a history.

## An archive split across two systems

All of the archive has full-text search, but it lives in two systems and neither is enough alone.

The first is the NLI Search API. It finds newspaper titles in the library's catalogue and returns their records. It has no newspaper content: no articles, no page text.

The second is JPRESS, the library's newspaper site, built on a platform called Veridian. It has all the content, with full-text search over the OCR of every page, the machine-read text of each scan. It has no REST API, and it sits behind a Cloudflare JavaScript challenge.

So the server is one MCP server with two clients. Catalogue questions go to the API through httpx. Content questions go to JPRESS through a real browser driven by Playwright. It is written in Python, version `3.11` or later.

## The tools

Six tools, split along the same line as the archive. Two use the API: `search_newspapers` searches the catalogue by subject or keyword, and `get_newspaper_metadata` reads a record's IIIF manifest. IIIF is the image-sharing standard libraries use to publish scans. Four use JPRESS: `search_articles` for full-text search, `list_newspaper_titles` to browse titles, `get_newspaper_issues` for the months a newspaper has issues, and `get_page_text` for an article's OCR text.

Issues come by month, not by day, because the newspaper's calendar page on JPRESS lists months.

`search_newspapers` takes a `query`, which is required, an optional `language` as a three-letter language code (`heb`, `eng` or `yid`), and an optional `max_results`, which defaults to `10`. `get_newspaper_metadata` takes one required `record_id`, the NLI record ID from a search result. Both return their result as JSON text.

## What the API will and will not do

I explored the APIs by hand and recorded what each one does in `PROGRESS.md`. Most of the design follows from it.

**The newspaper filter is dead.** The Search API lists `material_type=NEWSPAPER` as an option. It returns empty results for every query. The fields documented for content search, `text` and `pub_code`, are rejected as invalid.

**Newspapers are periodicals.** In the catalogue behind the API, newspapers are filed as periodicals. Filtering by `material_type=periodical` with a subject that contains "newspapers" returns real catalogue records.

This is the query that works, as recorded in the repository's `CLAUDE.md`. Replace `<your-api-key>` with your NLI API key. The lines join into one URL: the address, then the API key parameter, then each `&` parameter. Any HTTP client can send it.

```text
GET https://api.nli.org.il/openlibrary/search
  ?api_key=<your-api-key>
  &query=subject,contains,Hebrew newspapers
  &material_type=periodical
  &output_format=json
```

The query format is `field,operator,value`, joined with `AND;` for more fields, and the operators are `contains` and `exact`.

**IIIF has metadata and no pages.** The IIIF manifests are served at `https://iiif.nli.org.il/IIIFv21/{recordId}/manifest`. For newspapers they carry good metadata, such as alternative titles, publisher, dates and subjects, but `sequences: []`. There are no page images to read.

## The Cloudflare wall

JPRESS answers a plain request with a challenge page. Today `curl` with a browser user agent got HTTP `403` with a `cf-mitigated: challenge` header from `www.nli.org.il/he/newspapers/`.

`PROGRESS.md` lists what I tried against it, and all of it fails. Curl with a browser user agent, and httpx with browser headers and cookies, both get `403`. Playwright with headless Chromium, headed Chromium, the Chrome installed on the machine, Firefox, a persistent browser profile, a CDP connection to a browser that was already open, and launch flags that hide automation (`--disable-blink-features=AutomationControlled`) all stay on "Just a moment...". CDP is the Chrome DevTools Protocol, the channel automation tools use to drive Chrome.

Only real Chrome, opened by a person with no automation attached, passes the challenge. So the repository has a one-time setup command that opens Chrome with its own profile, waits for you to load the JPRESS page, copies the resulting cookies out of Chrome's cookie database and saves them to `~/.nli-newspapers-mcp/cookies.json`. The client loads those cookies each time it starts a browser.

That does not get through. `PROGRESS.md` says:

> Cookie injection alone does not work. Cloudflare detects Playwright-controlled browsers even with `cf_clearance` cookies and system Chrome (`channel='chrome'`).

`cf_clearance` is the cookie Cloudflare sets once a browser passes its challenge. The README still describes the cookie step as the working setup. Where they disagree, trust `PROGRESS.md`.

The paths listed there and not tried are undetected-chromedriver, which patches Chrome to remove automation markers, and nodriver, which drives Chrome over CDP without Playwright's flags. `PROGRESS.md` also notes that the MCP Playwright plugin `agent-browser` gets past Cloudflare where this client does not. Why is unknown.

**A blocked fetch looks like an empty result.** The client waits for the challenge to clear, and if it does not, it carries on anyway:

```python
        try:
            await self._page.wait_for_function(
                "() => !document.title.includes('Just a moment')",
                timeout=15000,
            )
        except Exception:
            pass
```

The parser then reads the waiting page, finds no articles, and the tool returns an empty list. An agent would conclude that the archive has nothing on its question. If a JPRESS tool returns an empty answer, that may mean Cloudflare blocked the request, not that no articles exist.

## How the parsing is built

The JPRESS tests run against HTML pages saved from the real site, not against the live site, so they give the same answer every run. Two parsing details matter if you scrape this site. The HTML that Playwright hands back has escaped quotes, and the text carries invisible Unicode direction marks around Hebrew runs. Both are cleaned before parsing, in `jpress_client.py`:

```python
def _clean_text(text: str) -> str:
    return BIDI_CHARS.sub('', text).strip()


def _fix_html(html: str) -> str:
    """Fix escaped quotes from Playwright serialization."""
    return html.replace('\\"', '"')
```

## What is checked and working

I ran the tests today in a fresh virtual environment.

**With the MCP library pinned below version `2`, all 20 tests pass,** in 7.56 seconds. The 20 tests are five model tests, four NLI client tests (the network faked with respx), six JPRESS parsing tests against saved HTML and five server tests. With `mcp` at `1.30.0`:

```bash
pytest -v
```

**Offline coverage:** all four JPRESS parsers read saved real JPRESS HTML correctly, according to `PROGRESS.md`; the tests assert this against the saved pages.

**Checked live, according to `PROGRESS.md`:** `search_newspapers` returned Hebrew newspaper records from the real API, and `get_newspaper_metadata` returned the title, alternative titles, publisher and dates from the real IIIF service. I did not re-run these today because they need an NLI API key.

## What is not working, or not proven

**A fresh install fails its server tests.** The repository leaves the library unpinned, as `mcp>=1.0.0`, so pip installs `mcp` `2.3.0` today. The server tests then fail before they start, with `AttributeError: 'Server' object has no attribute 'list_tools'`: 15 passed and one collection error. The server fails to load in Claude Code the same way. The fix I verified is `mcp<2`.

**The four JPRESS tools have never read a live page.** `search_articles`, `list_newspaper_titles`, `get_newspaper_issues` and `get_page_text` are tested only against saved HTML. The search form submission worked through the Playwright plugin during design, but never through this client. I have no measurement beyond test counts: no timings, no search quality, and no live run in which the cookie flow worked even once.

**The README's install location for the MCP block is not checked.** It says `~/.claude/settings.json`, but Claude Code reads MCP servers from a project's `.mcp.json` or from `~/.claude.json`.

**Open items in `PROGRESS.md`.** Search returns `20` per page with no next page; JPRESS has a `result_page` URL parameter that is not wired in. The date range fields `dafyq` and `datyq` are not wired in. Nothing limits the request rate, and JPRESS should be read at about one request per second. Nothing is cached, though the spec asked for a 24-hour cache. Some article pages load their OCR text by JavaScript after the page loads, and the client may not wait for it. A blocked request comes back as an empty result instead of a clear error.

## Do I use it

No. I stopped because I no longer needed it, not because of the Cloudflare block; full-text search never worked through my client, and I have not replaced the server with anything else. What is still worth having is the two catalogue tools, the query above and the saved-page tests. If what you need is "which Jewish newspapers does the library hold, and what are they called", the two API tools answered that against the live service when I checked them. Getting past Cloudflare would still not finish it, because of the open items above.

## Install it

The server needs Python `3.11` or later and an NLI API key, which you get by signing up at [api.nli.org.il/signup](https://api.nli.org.il/signup/). Clone the repository first with `git clone https://github.com/yodem/nli-newspapers-mcp`. Then, from the folder you work in:

```bash
cd nli-newspapers-mcp
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
playwright install chromium
```

After that install `mcp<2` (for example `pip install "mcp<2"`), so the server loads. Then run the tests:

```bash
pytest -v
```

The next step is optional, and given the cookie result above, expect the four JPRESS tools to stay blocked after it. The one-time Cloudflare setup opens Chrome with its own profile, looking for Chrome in the macOS and Linux install paths. You wait for the JPRESS page to load and close Chrome. It prints "Saved", the number of cookies and the file path, then "Done! Run the MCP server now."

```bash
python -m nli_newspapers_mcp.jpress_client
```

Then add the server to Claude Code. Replace `/path/to/nli-newspapers-mcp` with the folder you cloned into, and `<your-nli-api-key>` with your key. Put the block in a project's `.mcp.json` or in `~/.claude.json`.

```json
{
  "mcpServers": {
    "nli-newspapers": {
      "command": "/path/to/nli-newspapers-mcp/.venv/bin/python",
      "args": ["-m", "nli_newspapers_mcp.server"],
      "env": {
        "NLI_API_KEY": "<your-nli-api-key>"
      }
    }
  }
}
```

To check that it loaded, start Claude Code and look at its tool list: `search_newspapers` and `get_newspaper_metadata` should be there next to the four JPRESS ones. I kept no prompt from using the server; ask your agent in plain words to search the catalogue for a subject in one of the three languages, then fetch the metadata for the records it finds.
