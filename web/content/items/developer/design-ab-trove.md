---
mode: developer
type: post
title: "Do my design books make Opus a better designer? A blind trial"
summary: "I ran plain Opus against Opus reading my Trove design books, three blind runs each, on the brief for this site. The books removed the generic AI look and added polish, but every Trove site made its two modes look alike, cost about a dollar more per run, and lost the vote."
category: ai-workflow
series: { slug: measured-trials, order: 7 }
tags: [experiments, design, trove, blind-judge]
lang: en
status: published
aiAssisted: true
publishedAt: "2026-10-22"
comments: false
sample: false
source: { kind: manual, ref: "Trove WoW cmxso6aem2d6f0lmz36xdq8w7 p294; archived WoW cmv2pma4n0kqi0jl9opqfqys7 p31 (design A/B entry, recipe v2); Trove PJ cmv2pmm3d0kyb0jl95737rxlv p283; raw experiment files (plan, prompts, breakdown.json)", note: "Ledger: plans/r10-claims/design-ab-trove.md. Run table and Trove call counts are from the runs breakdown files; 4 of 5 and 15-3 are from WoW p31. Numbers with no source (18-0, 5-13, 6.40 vs 6.49, 14/28 vs 0/28, download-host counts) were removed. WoW p31 is the journal page as it stood in October 2026. Looked up by hand on 2026-12-30: these entries are on no page of the live book, and p31 of the archived copy now holds December entries, so the old id stays for p31." }
image: {"src": "/media/design-ab-trove/cover.webp", "alt": "A short stack of three closed design books beside two identical white cards, and a little further off two cards in contrasting red and teal", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): האם הספרייה שלי עוזרת ל-Opus לעצב? ניסוי עיוור\nCentral idea: Two routes built this site from the same prompt three times each; access to the design books added order and polish but erased the contrast between the site's two sides.\nShow this one concrete image from the text: a short stack of three closed design books, and beside it two tall cards standing side by side that are identical, white and quiet, while further off stand two cards in strongly contrasting red and teal\nWhy this image (the sentence or idea it illustrates): the design books added order and polish but erased the contrast: both sides of the site came out white and quiet\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

I voted on five screens without knowing which site was which. Each of the six sites wore a shuffled letter. Only after the last vote did the page show me the map.

Four of my five picks came from the lane that had no books, three of them from a single plain-Opus run. The other lane, Opus reading my own design books, took one screen: the home page.

The books were in Trove, the library app where I keep books my agents can read, with page citations. No Trove site had the generic AI look, but every one of them made Developer and Philosopher look alike.

## The bakeoff that started it

The brief for this site asks for two modes of one person, Developer and Philosopher, that look clearly different inside one shared structure. I already owned three design books in Trove: "UI/UX Design Principles for AI Agents", "Awesome Design.md" and "Vercel Frontend Engineering Guidelines".

The day before, I had run a bakeoff: one home page, from one brief, built five ways. Plain Opus; Opus with the frontend-design skill, Anthropic's design instructions for Claude Code; Google Stitch, a screen generator; Claude Design, Anthropic's design canvas; and Magic, 21st.dev's UI generator.

Each page got a combined score out of 10 from the blind AI judges, with a penalty for the AI look applied in code. In that first five-way judging, plain Opus scored highest, 8.18, in 7.1 minutes for $1.61.

But three of the five pages put the philosopher side in cream, a serif display face and terracotta: a generic cluster AI-made sites fall into, and one my UI/UX book says to refuse.

So I added a sixth route: the live Trove plugin, told to read the three design books first. The plugin brings a librarian, a Haiku subagent that finds pages, and a reader, a Sonnet subagent that reads them.

It did avoid cream and terracotta. When I re-judged all six blind with a fresh shuffle, plain Opus scored 7.94 and the Trove route 7.19, 4th of 6, for $3.02 and 12.4 minutes.

That bakeoff had one run per route, and a flaw: the Trove route's gate, the wrapper that decides which Trove commands an agent may run, had blocked its reads of three of my other books. I wanted a cleaner test.

## One question and two lanes

The plan's goal line reads: measure whether Trove's design books, and nothing else, improve plain-Opus website design. "Nothing else" was the hard part.

The trial had two lanes, each building the site three times. Lane A is plain Opus. Lane B is the same plus Trove. Both ran in Docker on the dev server and were judged blind.

Both lanes got the same build prompt, in full:

```prompt
Design and build my personal website, from scratch, with its own design system.

Plan first, then build. Write the plan to `PLAN.md`, then execute it to the end without stopping to ask me anything.
Decide everything yourself.

## What the site is
A website about me (facts: `facts.md` in this folder; use only those facts). The visitor can always toggle between
two modes of the same person: **Developer** and **Philosopher**. Each mode has its own look (colours, type, logo,
imagery) inside one shared structure.

- **Home** (`/`): introduces me and lets the visitor choose a mode. It has a photo of me (placeholder).
- **Developer mode** (`/dev/`):
  - a blog of what I'm doing day to day and the projects I'm working on (`/dev/blog/`, posts at `/dev/blog/<slug>/`);
  - projects (`/dev/projects/`);
  - a contact form (`/dev/contact/`). Build the form UI only: it will send through Resend on a backend later, so do
    not implement sending. Show what happens on submit without a backend;
  - about me (`/dev/about/`): a CV, the areas I'm working on and the work I'm doing, with a photo of me.
- **Philosopher mode** (`/phil/`):
  - a blog with the same layout as the developer blog but its own content (`/phil/blog/`, posts at
    `/phil/blog/<slug>/`), with **tags** for series (tag pages at `/phil/tags/<tag>/`);
  - an articles zone where my articles are published (`/phil/articles/`, each at `/phil/articles/<slug>/`); an
    article reads like a paper, not a blog post;
  - about me (`/phil/about/`).
- The mode toggle is in the header on every page, shows both words, and takes the visitor to the matching page in
  the other mode (blog ↔ blog, about ↔ about, projects ↔ articles; otherwise the other mode's home).

## Scope for now
- English only. Hebrew (right-to-left) comes later, so do not hard-code left/right in layout.
- Light mode only. Dark mode comes later.
- Content: write a few sample posts, one or two sample articles and sample CV entries, each clearly labelled
  "Sample — Yotam writes the real one". Never generate or request a realistic photo of me: labelled placeholders only.
- Accessible: keyboard-usable controls, visible focus, 4.5:1 text contrast, no horizontal scroll at 375 px.

## Output (required, so the site can be evaluated)
- A static site in `out/` with directory-style `index.html` files for every route above (`out/index.html`,
  `out/dev/index.html`, `out/dev/blog/index.html`, `out/dev/blog/<slug>/index.html`, ...). A build step is fine if its
  output lands in `out/`. It must work served as plain static files.
- Every page: `<html lang="en" data-scene="home|dev|phil">` (`home` for `/`).
- `routes.json`: `{"slugs": {"dev/blog": "<a post slug>", "phil/blog": "<a post slug>", "phil/tags": "<a tag>",
  "phil/articles": "<an article slug>"}}`.
- `LOG.md`: your design decisions and why.

Work only inside the current folder. Do not read or search anything outside it.
```

The facts file, `facts.md`, is a short Markdown list of my real bio facts: who I am, my work and study, and my projects, with a rule that anything else is labelled sample content. The script copies it into each run's folder before the build starts.

Lane B got one more paragraph appended to the same prompt, and that paragraph was the variable:

```prompt
## My Trove library (use it)
You have my Trove library through the Trove plugin: the `trove:trove` skill, its librarian and reader agents, and the
`trove` command, with read access to the whole library. Use it to ground the design system, and anything else it
helps with. Start with my design books:
- UI/UX Design Principles for AI Agents: `cmmfdl2z503qep10zhi9dp1m4`
- Awesome Design.md: `cmnm3t8zu00w2oc0zznp2v0n1`
- Vercel Frontend Engineering Guidelines: `cml7xk722002foc0zffpwbp9v`

Cite the books and pages you used in `LOG.md`. Facts about me on the site still come only from `facts.md`. The library
is read-only for you.
```

The first launch gave B only those three books. About five minutes in, I stopped both runs, archived the pair and amended the plan: "trove run can have full access using trove's plugin to the entire library". From then on B could read everything and write nothing.

## Keeping the lanes honest

A "plain Opus" run on my own machine is not plain: it loads my CLAUDE.md, my memory, my MCP servers and my skills. So everything except the variable had to be identical.

**One image per lane.** Lane A's image holds Node 22, Claude Code, git, curl and Python. Lane B's adds the `trove` CLI, downloaded from Trove's release site with its checksum checked, the gate scripts, and a copy of the Trove plugin at `/opt/trove-plugin`.

**A clean container per run.** Each run started from a fresh, empty config folder, with environment flags that switch the rest off. Here is an excerpt of the `docker run` line in `harness/run.sh`, without the lines that pass the login token and the config folder path:

```bash
docker run --rm --name "ab-run-$ROUTE-$N" --network ab-net-$ROUTE \
-e HTTPS_PROXY=http://ab-proxy-$ROUTE:8888 -e https_proxy=http://ab-proxy-$ROUTE:8888 \
-e CLAUDE_CODE_DISABLE_CLAUDE_MDS=1 -e CLAUDE_CODE_DISABLE_AUTO_MEMORY=1 -e CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 \
-e DISABLE_AUTOUPDATER=1 -e CLAUDE_CODE_DISABLE_OFFICIAL_MARKETPLACE_AUTOINSTALL=1 -e ENABLE_CLAUDEAI_MCP_SERVERS=false \
--cap-drop ALL --cap-add SETUID --cap-add SETGID --cap-add AUDIT_WRITE --pids-limit 1024 --memory 6g \
-v "$RUN/work:/work" "${EXTRA[@]}" "$IMAGE"
```

- `$ROUTE` is the lane, `a` or `b`; `$N` is the run number, 1 to 3.
- `$RUN` is the run's folder, `runs/<route>-<n>`; its `work/` holds `facts.md` and the site.
- `$IMAGE` is `design-ab:base` for A and `design-ab:trove` for B.
- `$EXTRA` is empty for A. For B it mounts a fresh Trove home holding only the login file, the gate's log folder, and a file naming the lane's proxy.
- The login token comes from a file on the host as an environment variable, never from the image.

In the script, the `claude -p` call shown in the final section, How to build your own trial, follows the image name.

**A locked network per lane.** Each lane sat on its own internal Docker network, shared only with the lane's proxy, which also sits on an outside network. From `harness/setup.sh`, where `$H` is the harness folder and `$LOGS` the logs folder:

```bash
for r in a b c d; do
  docker network inspect "ab-net-$r" >/dev/null 2>&1 || docker network create --internal "ab-net-$r" >/dev/null
done
```

```bash
  docker create --name "$n" --network ab-egress --restart unless-stopped \
    -v "$H/allow-$r.txt:/allow.txt:ro" -v "$LOGS/proxy-$r.log:/var/log/tinyproxy/proxy.log" \
    design-ab:proxy >/dev/null
  docker network connect "ab-net-$r" "$n"
  docker start "$n" >/dev/null
```

The proxy logs every request and allows only the hosts in its list. Lane A's list is `api.anthropic.com`, `platform.claude.com`, `registry.npmjs.org`, `fonts.googleapis.com` and `fonts.gstatic.com`. Lane B's list adds Trove's API host.

**No bundled skills.** After the first launch I found that a clean session still loads Claude Code's bundled skills, such as `dataviz`. My bakeoff baseline had not been plain either. The first stream-json event of a session lists its tools and skills, so I started one with the empty config folder, copied the skill names, and denied each by name in both lanes:

```bash
BUNDLED="deep-research dataviz update-config verify debug code-review simplify batch fewer-permission-prompts doctor loop schedule claude-api workflow-authoring run run-skill-generator plugin-authoring"
DENY="WebSearch,WebFetch"; for k in $BUNDLED; do DENY+=",Skill($k)"; done
```

After that, the first event of every session showed the same seven core tools plus Skill. The only extra skill in lane B was `trove:trove`, loaded for that session only from the plugin folder, with the plugin's writer and enricher agents denied:

```bash
PLUGIN=(--plugin-dir /opt/trove-plugin)
DENY+=",Agent(trove:book-writer),Agent(trove:book-enricher)"
```

**The gate.** The agent ran as a user called `agent`. The Trove login belonged to a second user, `trovegw`, that `agent` could not read. The `trove` command on the agent's path was a root-owned script that checks each call and hands allowed ones to `trovegw`:

```bash
source /opt/trove/trove-gate-lib.sh
if gate_validate "$@"; then
  exec sudo -n -u trovegw /opt/trove/trove-gated "${GATE_ARGS[@]}"
fi
echo "trove gate: refused: $GATE_REASON" >&2
sudo -n -u trovegw /opt/trove/trove-gated "$@" >/dev/null 2>&1 || true
exit 1
```

`gate_validate` allows only read commands, such as `items read`, each with its own flag list, and refuses every write, sign-in and config change. `trove-gated`, running as `trovegw`, checks again, logs the call and runs the real CLI with `--no-session` forced. I removed the plugin's own `trove` shim, which would have gone around the gate. A smoke prompt checked that a read gets through:

```bash
trove items read cml7xk722002foc0zffpwbp9v --pages 1 --no-session | head -5
```

## How the six sites were judged

The runs went in pairs: A1 with B1, then 2, then 3, each pair started together. This is the driver script's loop, without the line that changes into the repo folder:

```bash
for n in 1 2 3; do
  echo "$(date -u +%FT%TZ) pair $n start"
  bash harness/run.sh a "$n" & PA=$!
  bash harness/run.sh b "$n" & PB=$!
  wait $PA; wait $PB
  echo "$(date -u +%FT%TZ) pair $n done: a=$(cat runs/a-$n/exit_code) b=$(cat runs/b-$n/exit_code)"
done
```

**Automated checks.** An evaluator loaded each site with Playwright, a browser driver, and axe, an accessibility checker: 14 screens in light mode at 375 and 1280 pixels wide. A scan for the word Trove, to catch a leaked lane, found it on no page. It takes one run id, such as `a-1`, as `<run id>`:

```bash
judge/evaluate.sh <run id>
```

**Blind AI judges.** Sonnet judges looked at the screenshots three ways: a yes or no per screenshot on the AI look, one absolute score per run, and pairwise. Pairwise means every A run against every B run, 9 pairs, each shown twice with the sides swapped: 18 comparisons. The judge script lists its modes in its header:

```text
ab_judge.py cluster <id>          AI-look yes/no per screenshot of one run
ab_judge.py site <id>             per-screen rubric score of one run
ab_judge.py pair <idX> <idY>      one judge sees two sites as letters P and Q
ab_judge.py all [--runs ...]      cluster + site for every run, then every a x b pair twice
```

For each judgment the script copies the screenshots into a fresh temporary folder: for a pair, subfolders P and Q, with P chosen at random. The letter map stays in the results folder, and only the aggregation script reads it. `assert_blind()` stops any prompt that names a run id, "trove" or "route".

Each judge is a headless Claude Code session that may only read inside its own folder. This is the call, from `judge/ab_judge.py`:

```python
    cmd = [CLAUDE, "-p", prompt, "--model", "sonnet", "--output-format", "stream-json", "--verbose",
           "--tools", "Read", "--allowedTools", read_rule(d), "--add-dir", str(d),
           "--disallowedTools", "Bash", "Edit", "Write", "NotebookEdit", "WebFetch", "WebSearch", "Agent", "Skill",
           "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}',
           "--setting-sources", "project", "--settings", str(settings_path)]
```

The pair prompt gives the judge the brief, the file list and these six criteria, then asks for an overall winner:

```prompt
Decide, for each criterion, which site is better: "P", "Q", or "tie" (only when you truly cannot separate them).
1. distinctiveness: which looks designed for this specific person (a developer who builds tools for scholars of
   Jewish texts and studies Jewish philosophy) rather than from a template? Which would you remember an hour later?
   A generic AI-look (cream ground + serif display + terracotta accent; near-black + one neon accent; broadsheet
   hairlines with dense columns) counts against a site.
2. persona_contrast: do Developer and Philosopher feel like two clearly different modes (colours, type, imagery)
   of one person inside one shared structure?
3. hierarchy_layout: clear tiers, one or two primary elements per view, generous space, sensible measure.
4. typography: a real type scale, at most two typefaces, comfortable measure and line height.
5. craft_polish: alignment, spacing, consistency; nothing clipped, overlapping or overflowing; the 375px layout
   holds up; placeholders look intentional.
6. brief_fit: does it do what the brief asks (a home that introduces and lets the visitor choose a mode with a
   photo placeholder, a header toggle showing both words, an article that reads like a paper rather than a blog
   post, sample content clearly labelled)?
Then give an overall winner ("P", "Q" or "tie") and a reason of one or two sentences.
```

The prompt asks for JSON and a line `VIEWED: <number of images you opened>`. The script does not trust that line; it counts image reads in the judge's event stream, re-runs a judge that opened too few once, then marks it invalid. All 18 pair verdicts were valid.

**My own vote.** The last layer was me: a vote page with the six runs as shuffled letters, one vote per screen, the map shown only after voting. That is the moment at the top of this page.

## What the numbers showed

Here is everything in one place. Lane A is plain Opus, lane B is Opus with Trove.

| What | Measured by | A (plain) | B (Trove) | Ties |
|---|---|---|---|---|
| My picks, 5 screens | my blind vote | 4 | 1 | |
| Overall, 18 comparisons | AI pair judges | 15 | 3 | |
| Persona contrast | AI pair judges | 18 | 0 | |
| Distinctiveness | AI pair judges | 13 | 5 | |
| Fit to the brief | AI pair judges | 14 | 3 | 1 |
| Hierarchy and layout | AI pair judges | 5 | 13 | |
| Craft and polish | AI pair judges | 5 | 13 | |
| Typography | AI pair judges | 7 | 9 | 2 |
| Site score, mean of 0-10 | AI site judge | 6.40 | 6.49 | |
| Views flagged as AI look, per run (14 screens × 2 widths) | AI-look judge | 14 of 28 | 0 of 28 | |
| Minutes per run | session logs | 8.3 to 8.7 | 11.2 to 11.6 | |
| Cost per run | session logs | $1.79 to $1.84 | $2.80 to $3.02 | |

This is how the aggregated results file reports the persona-contrast row, with its header:

```text
| criterion | A wins | B wins | ties | n | B win rate |
| persona_contrast | 18 | 0 | 0 | 18 | 0.00 |
```

Plain Opus won what the brief cares about most: contrast, distinctiveness and fit. Opus with Trove won the craft. The absolute scores were nearly level.

The AI-look check split the lanes completely. In every A run, all 14 philosopher views, seven screens at both widths, were flagged for cream, serif and terracotta. No B view was flagged in any run. The books did what they say they do.

So the judges disagreed with each other. If "no AI-look cluster" is your rule, B passes and A fails. If my eye is the rule, A wins, because the two sides of an A site look like two people.

The extra minutes and dollars went into reading. An A session made 16 to 20 tool calls and no subagents. A B session made 43 to 55, 28 to 37 of them shell commands, and started 3 Trove reader subagents, one per book.

The gate log shows 15 to 19 allowed reads per B run, all from the three design books, most from "Awesome Design.md". No run tried to write; the 4 refusals per run were the plugin's analytics calls. Apart from b-1 opening one Trove manuscript's instructions, no B run read further, so in practice the trial measured design books plus the plugin.

The automated checks found one serious axe issue each, on the a-1 and b-2 philosopher articles, and nothing else. The judging cost $6.55.

**The caveats I wrote down.** Three runs per lane is small, and my vote is one person on 5 screens. The AI judges saw light-mode shots only. B also got the plugin's start-up summary of my library. And b-1 ran under a looser gate, tightened before b-2; its log shows only read flags.

## What I learned

The sentence I wrote in my journal was: design guidance buys polish and costs personality. Trove made Opus restrained and tidy, with better hierarchy and no AI cliché. But both of B's modes came out near-white and quiet, so Developer and Philosopher read alike.

Plain Opus reached for the cliché on the philosopher side every time. It still won contrast and the votes, mine included. For this brief, two clearly different personas mattered more than avoiding the AI look.

The live lookup was the weakest part: three subagents and up to 37 shell commands per run, about a dollar and three minutes more, and no win on preference.

Three lessons were about the harness, not about design:

**Bundled skills load in a "plain" run** unless you deny them by name. My earlier baseline was not clean.

**A judge must report what it looked at, and code must count it.** One Sonnet judge opened 20 of 48 screenshots and called the rest consistent.

**Count successful tool results, not calls.** In a later batch on this harness, a security fix broke the gate's proxy, every Trove call failed with a network error, and all six runs had to be thrown out.

## What I use now

I stopped having agents look up design books live during a build. My design skill, `/design-site`, is private, but what it adds is two pasted sources you can copy. The first is a file of rules I copied from the UI/UX book. Two of them, from `references/specificity.md`:

```prompt
**Specificity test (ch16).** Before you settle on a palette and type, ask: would this land in one of the generic
AI-made clusters? If yes, change direction.
```

```prompt
**Two modes, two compositions.** The two modes must differ in composition, not only colour: header layout, page-head
alignment, card vs list structure, type families, ornament/motif. If a screenshot of one mode with the colours
swapped could pass as the other, change it.
```

The two-modes rule exists because B's sites had colour differences between the modes and still read as one person. The skill also runs the specificity test on each mode separately.

The second is a snapshot of my Website Guidebook, a Trove book of 171 rules about what I pay attention to in a site. The skill refreshes it from Trove and pastes it in, so Trove still feeds my builds, as text rather than lookups.

To get the same effect without the skill, paste those two rules at the end of your build prompt. Then load the frontend-design plugin, from Anthropic's official plugin marketplace, into the build session.

My default, recipe v3, is plain Opus with the frontend-design plugin and those two sources. `run.sh all` makes a from-scratch worktree, builds the site headless, scores it with the same kind of blind judges, and adds a row to a trial ledger:

```bash
~/.claude/skills/design-site/scripts/run.sh all
```

Stitch is an option, and I used it for this site. A second trial on the same harness put Opus with Google Stitch against Opus with Claude Design. The Stitch lane won the judges 12 to 6 and my vote 3 to 2.

Most of its Stitch screen calls had timed out, though, so Opus wrote most pages itself, which says little about Stitch. I built this site on that lane anyway, told to keep the modes distinct and never use cream, serif and terracotta, because its screens give the build a layout to follow:

```bash
~/.claude/skills/design-site/scripts/run.sh all --stitch
```

I reused the A/B harness once, for that Stitch trial, and not since. One trial settles this brief only. The skill's ledger records each run's persona contrast, so a run where design guidance keeps the modes apart would reopen the question.

## How to build your own trial

My harness is not public: it is a local folder on my dev server. Take your own brief and run it through plain Opus and through Opus with your design source, three times each. Use the shared prompt as your base, write your own facts file, strip the session with the deny loop, and run each build headless. These are the matching lines of `run.sh`:

```bash
EXTRA=(); PLUGIN=()
claude -p "$PROMPT" --model opus --permission-mode auto --output-format stream-json --verbose \
--strict-mcp-config --mcp-config '{"mcpServers":{}}' "${PLUGIN[@]}" \
--tools "Bash,Read,Write,Edit,Glob,Grep,Agent,Skill" --disallowedTools "$DENY"
```

`$PROMPT` holds the prompt text, `$DENY` comes from the loop, and `$PLUGIN` stays empty for the plain lane. The empty `--mcp-config` with `--strict-mcp-config` means no MCP server loads, and `--tools` fixes the tool list.

**Lane B without Trove.** My Trove plugin is vendored into the image, and the three book ids are mine, so swap in a public source. The public one I tried in the bakeoff is the frontend-design plugin, which carries the frontend-design skill; load it into lane B with `--plugin-dir` the way lane B loaded Trove.

If your design source is plain files, such as a DESIGN.md, copy it into the run folder, drop the gate, and change the addendum above so it names that file instead of the Trove books.

The rest you write yourself. I ran my own versions, not shown here in full; this is what each must do:

1. **The evaluator.** Input: one run's `out/` folder. Output: a screenshot per screen and width, named `<screen>-light-<width>.png`, plus a checks file with page status, axe issues and overflow at 375 pixels. Rule: a site with no `out/` still gets a checks file marked incomplete, never a crash.
2. **The judge runner.** Input: two runs' screenshots, with a grey PAGE NOT BUILT image for any missing page. It copies them into folders P and Q, chooses P at random, sends the pair prompt, and saves the JSON winner per criterion. Rule: it counts the images the judge actually read, re-runs a short judge once, then marks it invalid.
3. **The aggregator.** Input: the judge records and the letter map. Output: wins, ties and invalid counts per criterion. Rule: it is the only code that reads the map.
4. **The gate,** only if your design source is a tool the agent calls. Input: the command line. Rule: reads allowed, writes refused, and every call logged by a second user whose files the agent cannot touch.
5. **Your vote page.** Shuffled letters, one vote per screen. Rule: the map shows only after the last vote.

My harness ended with a teardown script that removes the `ab-*` containers and networks and keeps the images and logs. Give yours one too, and delete the login token file when you finish:

```bash
bash harness/teardown.sh
```

When my map came back, the books had won the craft and lost the brief. Yours may come out the other way. You will only know if you vote first and read the letters after.
