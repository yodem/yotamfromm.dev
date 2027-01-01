---
mode: developer
type: project
title: "learn-toolkit"
summary: "A Claude Code plugin that teaches you a subject basics first: one command sends two web-search subagents by default, plus your own open search and library, merges what comes back, and writes a learning page. What it does, which backends it uses, what is checked and working, what is not, and how to install and run it."
category: ai-enablement
tags: [claude-code, plugin, research, learning, mcp, docker]
lang: en
status: published
outcome: active
publishedAt: "2026-10-22"
createdAt: "2026-03-17"
updatedAt: "2026-11-19"
comments: false
source: { kind: manual, ref: "GH yodem/learn-toolkit at abd6a37 (plugin README, SKILL.md, domains/*.md, references/firecrawl.md, references/web-research.md, infra/web-research README, lint-skill.sh, maintainer/); live run ~/dev/learn-research/learn-fastapi-dependency-injection", note: "Current state, checked 2026-11-19: lint 13/13, maintainer check clean offline, 14 maintainer tests OK, claude plugin validate passes, clean install connects exa and firecrawl keyless; firecrawl CLI scrape and search OK; server smoke 9 cases, launcher 20 tests (2026-11-04); hooks.json PostToolUse matcher Write." }
image: {"src": "/media/learn-toolkit/cover.webp", "alt": "Three paths that meet at one open notebook: one comes from a small globe, one from a shelf of books, and one from an old scroll", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): learn-toolkit\nCentral idea: A deep dive into a technology, a philosophical concept or a Jewish text, routing research across web search, a personal library and Sefaria.\nShow this one concrete image from the text: three paths that meet at one open notebook: one comes from a small globe, one from a short shelf of books, one from an old scroll\nWhy this image (the sentence or idea it illustrates): it routes research between web search, a personal library and Sefaria\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

`learn-toolkit` is a Claude Code plugin (an add-on that gives Claude Code new skills) with one command: you name a subject, and it teaches it to you, basics first. Behind that one command, several subagents search at the same time, each through a different backend. Their findings are merged, ranked and written up as a learning page, a local research folder and, if you want, a NotebookLM package and a Trove book.

```prompt
/learn-toolkit:learn <subject> [--domain tech|philosophy|judaism] [--language <code>] [--no-notebook] [--deep[=high|xhigh]]
```

This page describes the tool as it is now: how a run works, which backends it uses, what I have checked and found working, what is still weak, and how to install it. It is kept up to date rather than told as a history.

## How a run works

**It finds its tools first.** Before any research, the skill checks which backends it can reach and prints a matrix, for example `[Tavily MCP ✓] [Exa ✓] [Web research ✗]`. A missing backend degrades the run; only a run with no search backend at all stops. That one hard stop is why a run with a backend down still ends with a learning page.

**It picks one domain and says so.** Every subject goes to exactly one of three domains: `tech` for software and tooling, `philosophy` for arguments and thinkers, `judaism` when a primary Jewish text is the thing being studied. The domain sets the subagents, the order in which sources are trusted, and the output language (English for tech, Hebrew for the other two). The guess is announced before the first search, so a wrong one costs a rerun with `--domain`, not a run on the wrong sources:

```text
Domain: tech (inferred) — official docs, source repos, practitioner discussion. Override with --domain.
```

**It sizes the run before it fans out.** Tavily, Exa and Firecrawl are the paid-or-metered web lanes, and a run gets **two of them by default**. A simple subject (one well-defined term or tool) gets one; a complex one (a comparison, an open debate, several subsystems, or `--deep`) gets three, never more. The skill announces the count and its reason next to the domain, so a wrong guess is visible before any search:

```text
Web lanes: 2 (default) — tavily, exa, plus web-research.
```

The count is the model's judgement: nothing checks that a "simple" subject was really simple, which is why the call is printed where you can see it. Fewer lanes is not a guess about cost alone: below about three independent pieces of work, splitting into more agents costs more than it saves. Each domain lists its lanes in order (tech: Tavily, Exa, Firecrawl; philosophy and judaism: Exa, Tavily, Firecrawl), and the run takes the first ones that are connected. When a lane's backend is missing, its queries move to the first lane that runs.

The fan-out of a default tech run, with the fixed roles that do not count toward the cap:

```text
/learn <subject>
  │
  ├─ web lanes (2 by default; 1 simple, 3 complex)
  │    ├─ tavily     docs, community
  │    └─ exa        code, write-ups
  │    (firecrawl joins as the third lane,
  │     or replaces one that is missing)
  │
  ├─ web       open search, every run
  └─ library   Trove books
        │
        ▼
  merge digests → rank → basics first
```

**It fans out, and only digests come back.** The chosen lanes and the fixed roles are dispatched in one message. The fixed roles never count against the lane cap: the library (Trove), Sefaria for judaism, and the free open search on the web-research server, which runs on every run when it is connected. Each subagent keeps its raw pages to itself and returns a few lines per source, in this shape:

```json
[{"url": "...", "title": "...", "kind": "official_docs|tutorial|discussion|library|primary_text|deep_research",
  "why_it_matters": "one sentence", "key_claims": ["...", "..."]}]
```

The queries are written per domain and per backend. Exa gets a description of the page you want, not keywords:

```text
GOOD: "in-depth blog post explaining how <subject> works in production, with tradeoffs"
BAD:  "<subject> production tradeoffs"
```

Tavily gets recency as a parameter, never as words in the query:

```bash
tvly search "<subject> official documentation" --depth advanced --chunks-per-source 3 --max-results 6 --json -o "$OUT/docs.json"
tvly search "<subject> production issues" --depth advanced --chunks-per-source 3 --time-range year --include-domains reddit.com,news.ycombinator.com --max-results 6 --json -o "$OUT/community.json"
```

**It merges and teaches basics first.** The lead session dedupes the digests, ranks them by the domain's source order (for tech: official docs, then source code, then your Trove library, then practitioners, then tutorials and blog posts), and writes a ~500-word synthesis in three parts: basics, advanced usage, related research. The basics part defines its terms and gives a minimal example; a table is never the first thing you see. The same order goes into a learning page, published as a Claude Code Artifact and saved locally.

**The extras are optional, and each skips cleanly.** With NotebookLM set up, the run loads the sources into a notebook and generates a podcast, a mind map, flashcards, an infographic and a study guide. With Trove, it scans your library during research and, at the end, asks whether to file the findings into a field-research book. Without either, the run says so once and carries on.

## The backends

- **Tavily** (MCP server or the `tvly` CLI): official docs and community discussion.
- **Exa**: code, repositories and practitioner write-ups. It works without a key on a rate-limited free tier; `--deep` adds an Exa Agent pass, which needs a key and has a fixed price per effort level.
- **Firecrawl**: search plus clean markdown from pages other backends return thin, mostly JavaScript-heavy sites and public PDFs. The plugin points at Firecrawl's hosted MCP server with no key, on its keyless free tier (search, scrape and parse). If that tier refuses a call (its rate limit, or a VPN it does not accept), the lane switches to the `firecrawl` CLI signed in to a free account, and drops out only when that fails too. Each Firecrawl lane is capped at 2 searches and 3 scrapes.
- **Trove**: your own library of books that agents read with page citations. The `library` subagent runs on every domain when the `trove` CLI is present.
- **Sefaria**: primary Jewish texts, `judaism` only, set up as its own MCP server.
- **web-research** (self-hosted, runs on every run when connected): [elad12390/web-research-assistant](https://github.com/elad12390/web-research-assistant) by Elad Ben Haim, an MCP server with 16 tools. It adds search nobody meters (through SearXNG, which you host yourself), a fetch that escalates to a stealth browser and a proxy when a site blocks it, and lookups for packages, GitHub repos, changelogs and API docs. Elad shared it with me in a community group, and it is the reason the plugin no longer depends on rented search alone.

When web-research is up, every run gets a `web` subagent; on tech it also does the package, repo, changelog and API-docs lookups. It returns the same digests as every other subagent, with one batch call of up to 20 queries or URLs. When it is not connected, the run says so in bold and carries on. When Tavily is missing or Exa is rate-limited, each subagent gets at most 2 Exa searches plus 3 fetches and prefers the free batch search. Adding this backend replaced nothing: a check fails if Tavily, Exa, NotebookLM or Trove is mentioned less in the skill files after a change than before.

His server runs unchanged, pinned to one commit, in Docker on a machine of mine that stays on, and I reach it over Tailscale. A small launcher in front of it listens only on the Tailscale address, refuses to start without a token, checks the token on every request, and refuses internal addresses, so a page an agent reads cannot steer it to my router (an SSRF guard, for server-side request forgery).

The plugin loads five MCP servers: `tavily`, `exa`, `exa-agent`, `firecrawl`, which needs nothing, and `web-research`, which is blank unless you set its URL. The Firecrawl entry is only a URL:

```json
"firecrawl": {
  "type": "http",
  "url": "https://mcp.firecrawl.dev/v2/mcp"
}
```

The web-research entry takes the URL and token from two optional settings:

```json
"web-research": {
  "type": "http",
  "url": "${user_config.web_research_url}",
  "headers": {
    "Authorization": "Bearer ${user_config.web_research_token}"
  }
}
```

A blank URL fails only that server; Tavily and Exa still connect. A wrong token shows `AUTH_HEADER_REJECTED` in `/mcp`.

## What is checked and working

The marketplace installs only the plugin folder, so these checks need a clone. Clone it, then `cd learn-toolkit`; every block below runs from the clone's root:

```bash
gh repo clone yodem/learn-toolkit
```

**The skill's lint passes all 13 checks.** It checks that every variable the skill uses is defined, that every command it runs is allowed, that stated counts match their lists, that every Exa tool named in prose is enabled, that deprecated tools appear nowhere, that referenced files exist, that phases are in order, and that web-research stays optional, its token is marked sensitive, and its tool names are real:

```bash
bash plugins/learn-toolkit/scripts/lint-skill.sh
```

**The backend drift checker is clean and its 14 tests pass.** It compares the plugin with the live Exa and Tavily tool lists; `--offline` runs only the static checks:

```bash
python3 maintainer/check-backends.py
python3 -m unittest discover -s maintainer/tests
```

**The plugin validates.** If a backend is missing while its key is set, run this before restarting anything; it is how an unknown server type that made Claude Code drop the search servers silently was found:

```bash
claude plugin validate plugins/learn-toolkit
claude mcp list 2>&1 | grep -E 'tavily|exa'
```

**A clean install works.** This installs the plugin into a throwaway Claude Code config. With no keys set, expect Exa and Firecrawl connected, Tavily rejected, Exa Agent asking for auth, and web-research unset:

```bash
T=$(mktemp -d); CLAUDE_CONFIG_DIR=$T claude plugin marketplace add "$PWD" && \
CLAUDE_CONFIG_DIR=$T claude plugin install learn-toolkit@learn-toolkit-marketplace && \
CLAUDE_CONFIG_DIR=$T claude mcp list 2>&1 | grep -E 'tavily|exa|firecrawl|web-research'
```

If `claude` is a shell function or alias on your machine, call the binary (`whence -p claude`) so the temporary config is honoured.

**The Firecrawl CLI works.** After signing in, its own install check scrapes one page to a file:

```bash
mkdir -p .firecrawl
firecrawl --status
firecrawl scrape "https://firecrawl.dev" -o .firecrawl/install-check.md
```

**The web-research server passes its smoke checks.** A smoke client with 9 cases runs against the live server: health, bad tokens, the 16 tools, a real search, a JavaScript-only page, and internal addresses that must be refused. The launcher has 20 tests of its own, all unit tests.

**A full run worked before the lane cap.** With Tavily, Exa, web-research and Trove all up, a run on FastAPI dependency injection used six subagents and about 40 unique sources. The changelog tool found recent releases that change how dependencies validate, which no other backend brought back.

## What is not working, or not proven

- **No end-to-end test runs `/learn` itself, and the lane cap is not proven in a full run yet.** The checks above cover the parts. The last full run used six subagents; whether two lanes plus the open search find as much, and how Firecrawl's lane does, is untested.
- **Nothing measures whether a run beats a plain search.** My evidence is that I use it and that the full run found things the others missed.
- **The output hook fires on `Write`, not on `Edit`,** so a file the run edits instead of writing is not validated.
- **The SSRF guard has known holes.** A public page that redirects to an internal address is not caught, and neither is a name whose DNS answer changes between the check and the fetch. The real fix is a firewall rule on the server; it is written down in the infra README as a known limit.
- **The proxy is not set up.** Everything above ran without one, so how much it unblocks is untested.
- **Most of the value depends on keys and self-hosting.** Without any key, a run has Exa and Firecrawl on their rate-limited free tiers and your own books; a parallel fan-out shares those limits.

## Do I use it

Yes, for every new subject I want to learn properly. It is the first thing I run before reading on a topic, and I keep the web-research server on for it. What it does not replace is reading the sources it finds.

## Install it

Inside Claude Code, add the marketplace and install the plugin. Installation asks for an optional Tavily key and Exa key and stores them in the system keychain. Type a key only into that prompt, never into the chat.

```prompt
/plugin marketplace add yodem/learn-toolkit
/plugin install learn-toolkit@learn-toolkit-marketplace
```

From a terminal, once the marketplace is added, the install is one line:

```bash
claude plugin install learn-toolkit@learn-toolkit-marketplace
```

A Tavily key comes from app.tavily.com and an Exa key from dashboard.exa.ai/api-keys. Without an Exa key, Exa runs on its rate-limited free tier.

To add or change a key later, run this in Claude Code:

```prompt
/plugin configure learn-toolkit@learn-toolkit-marketplace
```

Without a Tavily key, use the Tavily CLI: keyless search works without a login, and `tvly init` signs you in. Search works on an older CLI; `--deep` needs a newer one. Upgrade with `tvly update`, or `uv tool upgrade tavily-cli` on versions without that command. Check the login with `tvly auth`, not `tvly --status`:

```bash
curl -fsSL https://cli.tavily.com/install.sh | bash && tvly init --agent claude-code
tvly update
tvly auth
```

Firecrawl needs no setup. For the signed-in fallback, install its CLI and sign in on the website when the browser opens:

```bash
npx -y firecrawl-cli@latest init --all --browser
```

NotebookLM is optional. Install the notebooklm-mcp server named in the plugin README by following that server's own README, then log in once:

```bash
nlm login
```

The skill detects it by looking for tools named `mcp__notebooklm-mcp__notebook_create` and the like. Without them, `--no-notebook` is the supported path.

**The web-research backend (optional).** It needs an always-on machine with Docker and a private network to reach it; I use my dev server over Tailscale. The steps are in the [infra README](https://github.com/yodem/learn-toolkit/tree/main/infra/web-research), with the proxy, logs and token rotation. From a clone:

```bash
cd infra/web-research
cp .env.example .env && chmod 600 .env      # edit it
docker compose up -d --build
python3 smoke.py --url http://$WRA_BIND_IP:8765/mcp --token-file .token --case healthz tools_16 ssrf_blocked
```

Then set `web_research_url` (`http://<WRA_BIND_IP>:8765/mcp`) and `web_research_token` in the plugin settings. Type the token only into that prompt:

```prompt
/plugin configure learn-toolkit@learn-toolkit-marketplace
```

If you only want Elad's tools in Claude Code, without my plugin, his README has its own install.

## Run it and check what came back

`--language` overrides the default output language. `--no-notebook` skips the NotebookLM package. `--deep` adds an Exa Agent research pass, which needs an Exa key and is billed per run. These are examples from the plugin's README:

```prompt
/learn-toolkit:learn Next.js App Router
/learn-toolkit:learn the Ship of Theseus and personal identity
/learn-toolkit:learn Rust ownership and borrowing --no-notebook
/learn-toolkit:learn Kafka event streaming --language en
```

Every run saves its research locally, whatever backends were up:

```text
$HOME/dev/learn-research/learn-<topic-slug>/
  README.md              — index with TOC, metadata, domain, date
  research-summary.md    — ~500-word synthesis
  sources/
    01-primary.md        — official docs, or Sefaria text, per domain
    02-library.md        — Trove sources
    03-community.md      — discussion and practitioner sources
    04-articles.md
```

Read the README at the top of the folder first: it lists which backends answered. If one is missing while its key is set, run `claude plugin validate`.

The Trove half needs a Trove account; its `trove` CLI comes with the `candlekeep-cloud` plugin (CandleKeep is Trove's former name). Without `trove` on your path, the skill skips both Trove steps silently. With it, a yes at the end of the run makes the skill run these commands from its Trove reference. You do not type them; they show what lands in your library:

```bash
trove items create "Field Research — <Topic>" \
  --description "Field research on <Topic>. Started by learn-toolkit on <YYYY-MM-DD>." \
  --no-session
trove items enrich <id> \
  --add-prompt '{"prompt":"Consult this book for field-research findings on <Topic>, including sources consulted and open questions.","context":"Field research filed by learn-toolkit /learn","multiBook":false}' \
  --sample-question "What did the field research on <Topic> conclude?" \
  --no-session
trove items append <book-id> --file <path-to-entry.md> --no-session
trove items read "<book-id>:<n>" --no-session   # the ONLY valid verification
```

The last command is the check: a TLS error can hit the response while the write succeeded, so only reading the page back proves it.
