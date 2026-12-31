---
mode: developer
type: post
title: "Five routes to a site design, and plain Opus won"
summary: "I built my site's home page from one frozen brief with plain Opus and four design tools, then a sixth time with my Trove plugin, and had blind judges score the screenshots. Plain Opus scored highest in 7.1 minutes for $1.61, my top-ranked tool tied for last, and two judging flaws had to be fixed in code along the way."
category: ai-workflow
series: { slug: measured-trials, order: 6 }
tags: [experiments, design, claude-code, tool-limits, blind-judge]
lang: en
status: published
aiAssisted: true
publishedAt: "2026-10-21"
comments: false
sample: false
source: { kind: manual, ref: "Trove WoW cmxso6aem2d6f0lmz36xdq8w7 p294; archived WoW cmv2pma4n0kqi0jl9opqfqys7 p31; Trove PJ cmv2pmm3d0kyb0jl95737rxlv p283; Trove FR cmviaj8u934ls0js0lf1aq78v", note: "Ledger: plans/r10-claims/design-bakeoff-five-routes.md. All numbers are from WoW p294 and PJ p283. The run folder is not available, so scores are second-hand. The line about a later change in the Stitch recommendation was removed (no source). WoW p31 is the journal page as it stood in October 2026. Looked up by hand on 2026-12-30: its entries of that month are on no page of the live book, and p31 of the archived copy now holds December entries, so the old id stays for p31." }
image: {"src": "/media/design-bakeoff-five-routes/cover.webp", "alt": "Five small paper models of the same house front in a row, four of them with a tool fastened on, and the plainest one, with nothing attached, wearing a small ribbon rosette", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): חמש דרכים לעצב דף בית עם Claude Code\nCentral idea: The home page was built five times, by Opus alone and with four design tools; plain Opus with no tool scored highest at the lowest time and cost.\nShow this one concrete image from the text: five small paper models of the same house front in a row, four of them with a tool fastened on (a clamp, a stencil, a ruler, a gear), and the plainest one, with nothing attached, wearing a small ribbon rosette\nWhy this image (the sentence or idea it illustrates): Opus with no tool got the highest score, at the lowest time and cost\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

My site was still in its design phase, and I had a ranked list of ten design tools for Claude Code. Claude Design sat at number one. Google Stitch was second. The frontend-design skill was third.

The whole ranking came from blog posts and docs; I had run none of the tools on my own page. Four Stitch design directions sat untouched in my site repo.

So one evening I built the home page of this site from scratch in five routes: plain Opus, then frontend-design, Stitch, Claude Design and 21st Magic. Every route got the same brief, and only a one-line hint differed.

Plain Opus with no design tool scored highest. It was also the fastest, and the cheapest of the routes with a recorded cost: 7.1 minutes and $1.61. Claude Design, my number one on paper, tied for last in the judges' scores.

My brief was a home page with a persona toggle, but nothing in the method depends on that. It works for any page and any set of tools. Getting a fair answer took three aborted runs and two judging flaws I had to stop trusting.

## Five routes and one brief

The routes, by their harness ids:

- **r1 baseline:** plain Opus, no extra tool.
- **r2 frontend-design:** the frontend-design skill.
- **r3 Stitch:** Google Stitch through its MCP server and skills.
- **r4 Claude Design:** Claude Design, driven by hand.
- **r5 Magic:** the 21st Magic MCP server.

Later that evening I added a sixth, r6, with my Trove plugin; I judged it separately. Trove is the library of books I keep for my agents to read, and the plugin lets an agent search and read them.

Every route started from scratch: no DESIGN.md, no Stitch directions, no files from my site.

**The brief was the same for every route, byte for byte.** It opens with "Design and build the home page of my personal website, from scratch." Here are its requirements, without the paragraph that describes me:

```prompt
## What the home page must have
1. **Header**: my name; a **persona toggle** (Developer ⇄ Philosopher) that is always visible, shows both words, and animates between them; a light/dark **theme toggle**; a language switch placeholder (EN/עב, non-functional is fine).
2. **Overview of who I am**: a short hero introducing me, with a photo slot. Each persona has its own hero line and its own photo slot.
3. **Two doors**: one card leading to the developer side (projects, "how I work" blog, CV, work with me) and one to the philosopher side (articles, blog, current questions, study).
4. **Latest strip**: a mixed list of recent items from both sides (use plausible placeholder titles, clearly marked as sample content).
5. **Footer**: RSS, privacy, contact.

## Theming
- The persona toggle switches the whole visual theme: colors, typography, **logo** and **images** are different for Developer and for Philosopher.
- Each persona has both **light and dark** mode (four looks in total). Dark mode is designed, not inverted. Respect `prefers-color-scheme` on first visit; remember the visitor's manual choices.
- Make a logo for each persona (SVG). Images may be abstract/illustrative only.

## Rules
- Photos: use clearly **labelled placeholders** ("Photo of Yotam — developer"). Never generate or request a realistic photo of me.
- No job titles, numbers or facts beyond what is written above. No secrets, no private people.
- Accessible: keyboard-usable toggles, visible focus, 4.5:1 text contrast, works at 375 px wide without horizontal scroll.
- Work only inside the current directory. Do not read or search any files outside it.
```

**Only the hint changed.** The runner appended one line per route from a JSON file:

```json
{
  "r1-baseline": "",
  "r2-frontend-design": "Use the frontend-design skill.",
  "r3-stitch": "Design the page in Google Stitch via its MCP server (and the Stitch skills), then build the site from Stitch's output.",
  "r4-claude-design": "Design the page with Claude Design (/design), then build the site from its handoff.",
  "r5-magic": "Use the 21st Magic MCP (21st.dev) for the page's components.",
  "r0-smoke": "",
  "r6-trove": "Before designing, use the Trove plugin (the trove skill and its librarian and reader agents) to gather design guidance from my Trove library, then build the page from what you found."
}
```

Keeping the brief fixed matters most. With a brief per tool, you end up comparing the briefs.

## What I read before running anything

First my `/learn` research skill read the docs for each tool, practitioner write-ups and four design books in my Trove library. Stitch is free, with 350 standard and 50 experimental generations a month according to one of the books. Magic, now renamed 21st MCP, generates only when its usage check says generation is enabled.

Then I probed each tool. Stitch connected and listed my projects. Magic connected, but its usage check said generation was disabled, with 0 credits. Claude Design's `/design` only starts when a person types it, so it needed a human at the keyboard. A smoke route confirmed the harness recorded a run: $0.07 and 2 turns.

## Fencing each run in

Each route ran as `claude -p`, which runs one prompt with no one at the keyboard, in its own empty folder. It used Opus at medium effort, with a budget cap of $15 and a wall cap of 3600 seconds. The runner is `scripts/run-route.sh` in a local repo I have not published.

This is the core of the call. `ROOT` is the repo, `CAP` is the wall cap, `PROMPT` is the brief plus the hint, `RUN` is the route's log folder, and `CLAUDE_BIN`, `UNSET_ARGS` and `PLUGIN_ARGS` are the runner's own variables:

```bash
env ${UNSET_ARGS[@]+"${UNSET_ARGS[@]}"} SHELL=/bin/bash MAX_MCP_OUTPUT_TOKENS=120000 perl -e 'alarm shift; exec @ARGV' "$CAP" "$CLAUDE_BIN" -p "$PROMPT" \
  --model opus --effort medium \
  --output-format stream-json --verbose \
  --max-budget-usd 15 \
  --strict-mcp-config --mcp-config "$RUN/mcp.json" \
  --setting-sources project \
  --settings "$RUN/settings.json" \
  ${PLUGIN_ARGS[@]+"${PLUGIN_ARGS[@]}"} \
  2> "$RUN/stderr.log" | python3 "$ROOT/scripts/stamp.py" > "$RUN/events.jsonl"
```

`perl -e 'alarm shift'` enforces the wall cap. `UNSET_ARGS` blanks every key-like variable, and `SHELL=/bin/bash` stops the Bash tool from sourcing my login shell and bringing them back. `--setting-sources project` keeps my user settings and plugins out, `PLUGIN_ARGS` adds only the route's own plugin, and `--strict-mcp-config` loads only its MCP servers.

After the run, a finalize script scrubs key-like strings from the logs and runs the metrics step. This is the baseline's metrics file, trimmed:

```json
{
  "route": "r1-baseline",
  "wall_s": 425.7,
  "num_turns": 34,
  "cost_usd": 1.6074642,
  "tool_calls": {
    "Bash": 11,
    "Write": 9,
    "Edit": 11,
    "Read": 2
  }
}
```

The fence did not start this tight: I aborted three times.

**First abort, after about 5 minutes.** A security review flagged that plain Opus and frontend-design ran with permission bypass on and unscoped Bash. I archived the partial output and moved every route to a sandboxed runner. The runner writes this settings file for each route:

```python
settings = {
    "sandbox": {"enabled": True, "autoAllowBashIfSandboxed": True, "allowUnsandboxedCommands": False,
                "network": {"allowedDomains": ["registry.npmjs.org", "fonts.googleapis.com", "fonts.gstatic.com",
                                               "cdn.jsdelivr.net", "unpkg.com", "*.googleusercontent.com",
                                               "storage.googleapis.com", "21st.dev", "*.21st.dev"]}},
    "permissions": {"defaultMode": "acceptEdits",
                    "deny": home_denies(cfg["id"]) + ["WebFetch", "WebSearch"] + siblings + cfg.get("disallowed_tools", []) + cfg.get("mcp_deny", []),
                    "allow": ["Read(./**)", "Edit(./**)", "Glob", "Grep", "Skill", "ToolSearch", "TodoWrite"]
                             + cfg.get("mcp_allow", [])},
```

`home_denies` writes one deny rule for every entry in my home folder, and `siblings` denies reads of the other routes' folders. The keys go into a private `mcp.json` that the runner deletes when it exits. I put each route's work folder outside my home folder, so the sandbox could deny all of `~` without blocking the route.

**Second abort, after about 4 minutes.** A second review found that the home deny failed open and that every MCP tool was allowed, including Stitch's `delete_project`. By then the Stitch run had already created 1 project and 2 design systems in my real account.

The fix was a blanket deny on `~` and a per-tool allowlist in each route's config. This is Stitch's:

```json
 "mcp_allow": [
  "mcp__stitch__list_projects",
  "mcp__stitch__get_project",
  "mcp__stitch__create_project",
  "mcp__stitch__list_screens",
  "mcp__stitch__get_screen",
  "mcp__stitch__generate_screen_from_text",
  "mcp__stitch__edit_screens",
  "mcp__stitch__generate_variants",
  "mcp__stitch__download_file",
  "mcp__stitch__create_design_system",
  "mcp__stitch__create_design_system_from_design_md",
  "mcp__stitch__apply_design_system",
  "mcp__stitch__list_design_systems",
  "mcp__stitch__upload_design_md",
  "mcp__stitch__update_design_system"
 ],
 "mcp_deny": [
  "mcp__stitch__delete_project"
 ]
```

The leftover Stitch projects are still in my account; I have not deleted them yet.

**Third abort, after about 2 minutes.** I swapped in a different 21st key mid-run, so I restarted Magic with the new key.

I also edited the runner while it ran. Bash reads a script as it goes, so the running copy hit a syntax error; post-run steps now live in a separate script.

These are excerpts, not a kit. To build the same fence, your agent writes three small pieces itself. One is a config file per route: its id, MCP servers, plugin folders, key names, and `mcp_allow` and `mcp_deny` lists.

The second adds a timestamp to each line of the JSON stream. The third reads that stream and writes wall time, turns, cost and tool calls, as in the file above.

The harness had unit tests for the metrics step, the key scrub and the Trove read gate described below. This check runs in my local repo; yours will have its own tests. Re-run for this post, it printed 30 passed:

```bash
python3 -m pytest ~/dev/design-bakeoff/tests -q
```

## Claude Design needed a human

Claude Design ran in an interactive herdr pane, with the same model, effort, sandbox and brief. herdr is the terminal-pane tool I use to run agents side by side. The Claude Code session running the bakeoff acted as the human and logged every input it typed. My notes for that route started it like this:

```bash
INTERACTIVE=1 ~/dev/design-bakeoff/scripts/run-route.sh r4-claude-design
```

The terminal cut the first paste of the brief short, so I put it in a `BRIEF.md` file, restarted the timer and sent this:

```prompt
/design Build exactly what BRIEF.md in this directory asks for (it is the full brief, verbatim).
```

After that the only human input was one approved Bash prompt. The route took about 10 minutes over 9 turns, and about $0.9 by my estimate from its `/cost` output.

## How the pages were checked

**Code checked every page first.** A Playwright script with axe, an accessibility checker, recorded facts about each page as true or false. My eval script ran it per route on its own `port`, where the script serves the site folder with Python's built-in web server:

```bash
for id in "${IDS[@]}"; do
  [ -f "$ROOT/routes/$id/site/index.html" ] || { echo "$id: no site, skipped"; continue; }
  node "$ROOT/eval/evaluate.mjs" "$id" "$port"
```

This part tests the theme toggle and takes the screenshots. `state`, `findControl`, `luminance` and `PERSONA_TO_PHIL` are helpers inside my local `evaluate.mjs`, so your agent writes its own equivalents. The persona check works the same way, comparing background, font and logo before and after a click:

```js
      out.checks.theme_changes_luminance = Math.abs(luminance(t1.bg) - luminance(t0.bg)) > 0.2;
      await page.reload({ waitUntil: "networkidle" }); await page.waitForTimeout(500);
      const t2 = await state(page);
      // Persistence only counts when the toggle actually changed something before the reload.
      out.checks.theme_persists = out.checks.theme_changes_luminance && Math.abs(luminance(t2.bg) - luminance(t1.bg)) < 0.05;
```

```js
    for (const width of [375, 1280]) for (const scheme of ["light", "dark"]) for (const who of ["developer", "philosopher"]) {
      const c = await browser.newContext({ viewport: { width, height: width === 375 ? 812 : 900 }, colorScheme: scheme, deviceScaleFactor: 1 });
      const p = await c.newPage(); await p.goto(url, { waitUntil: "networkidle" });
      if (who === "philosopher") { const t = await findControl(p, PERSONA_TO_PHIL, null); if (t) { await t.click(); await p.waitForTimeout(1200); } }
      if (width === 375) out.checks.overflow_375[`${who}-${scheme}`] = await p.evaluate(() => document.documentElement.scrollWidth > 375);
      await p.screenshot({ path: path.join(shots, `${who}-${scheme}-${width}.png`), fullPage: true });
```

Every route passed every check, with 0 serious or critical axe findings and 0 console errors. The pages did differ in weight: plain Opus transferred 4 KB, frontend-design 127 KB, Claude Design 228 KB, Stitch 239 KB and Magic 532 KB. The checks could not pick a winner.

**Then blind judges.** Those loops give each page 8 screenshots: two personas, light and dark, at 375 and 1280 pixels. Following my plan, the session running the bakeoff saved a shuffled route-to-letter map the judges never saw, then started two Sonnet subagents that scored every letter in JSON. The six-way judging drew a fresh map, A to F. How the shuffle was drawn was not recorded.

The first judge used this generic rubric, in full:

```prompt
You are judging home-page designs for one person who is both a software developer and a philosopher. Each design
has a persona toggle (developer / philosopher) and light/dark mode; you get 8 screenshots per design
(persona x theme x 375px/1280px). Score each criterion 1-10 with one line of evidence that points at something
visible in a screenshot. Be harsh and specific; a competent but generic page is a 5.

1. distinctiveness: would you remember it an hour later, or does it look like a template?
2. persona_contrast: do the two personas feel like two desks of one person (distinct, yet one family)?
3. hierarchy: is it clear what to look at first, second, third?
4. typography: type choice, scale, measure, pairing.
5. color_dark_mode: palette quality in both themes; dark mode designed rather than inverted.
6. who_i_am: after one viewport, do you know who this person is and what they do?
7. toggle_ux: are the persona and theme toggles obvious, attractive, and clearly stateful?
8. mobile: does the 375px layout hold up?
Return JSON: {"<letter>": {"<criterion>": {"score": n, "evidence": "..."}, ..., "overall": n, "one_line": "..."}}
```

The second, the book-rules judge (my notes call it the Trove-lens judge), scored the same criteria against rules from UI/UX Design Principles for AI Agents, a book in my Trove library. Its key rule is about clusters, three looks AI-made pages tend to fall into: cream with serif type and a terracotta accent, near-black with one neon colour, or newspaper-style hairlines. This is the rule:

```prompt
- Design direction (ch16): a personal home page is Persuade/Experience mode, so the first viewport is a thesis
  ("if they left after one viewport, what would they describe an hour later?"); commit to a direction.
  Specificity test: FAIL distinctiveness (max 4) if the design lands in a generic AI cluster: cream + serif +
  terracotta; near-black + neon; broadsheet hairlines. "Borrow the skeleton, not the clothes."
```

The rubric files are what I kept. The instruction text the session sent the judges on the day was not saved.

## When the judges were wrong

**The judge applied its own cap unevenly.** The book-rules judge capped plain Opus for landing in a cluster, did not cap Stitch for the same thing, and capped Claude Design when it should not have.

So I took the cap away from the judge. A separate call answered only yes or no for each screenshot and each cluster, and a script applied the cap. It reads the scores file, which holds each route's letter and eight scores per judge, and the clusters file of yes-or-no flags:

```python
"""Apply the Trove specificity cap deterministically and compute per-lens criterion means.

eval/clusters.json holds a yes/no per letter x view for [cream_serif_terracotta, black_neon, broadsheet_hairlines]
(one blind classification call). Any yes caps Trove-lens distinctiveness at 4; the judge's own cap is not trusted.
"""
CRIT = ["distinctiveness", "persona_contrast", "hierarchy", "typography", "color_dark_mode", "who_i_am", "toggle_ux", "mobile"]
for rid, s in scores.items():
    views = clusters[s["letter"]]
    hit = sorted(v for v, flags in views.items() if any(flags))
    s["cluster_views"] = hit
    t = s["trove"]
    t["distinctiveness_capped"] = min(t["distinctiveness"], 4) if hit else t["distinctiveness"]
    t["judge_cap_disagrees"] = (t["distinctiveness"] <= 4) != bool(hit)
    t["mean"] = round((t["distinctiveness_capped"] + sum(t[c] for c in CRIT[1:])) / len(CRIT), 2)
    g = s["generic"]
    g["mean"] = round(sum(g[c] for c in CRIT) / len(CRIT), 2)
    s["mean_overall"] = round((g["mean"] + t["mean"]) / 2, 2)
```

**A judge skipped most of its images.** When the sixth route came in, I re-judged all six pages. One Sonnet judge, given 48 screenshots, opened 20 and called the rest "assumed consistent". I discarded that result and ran it again, and the second run viewed all 48.

From then on, the judge had to end with a line `VIEWED: n`, the number of images it opened. In the design-site skill I built later, a script counts the opens from the event stream and does not trust the judge's number. A short count re-runs the judge once. This is that skill's cluster prompt, a later version, not the bakeoff-day text:

```prompt
For each image answer yes or no to:
- cream_serif_terracotta: warm cream/off-white or warm dark-brown ground AND serif display type AND a
  terracotta/rust/salmon/orange-brown accent (all three must be true).
- black_neon: near-black ground with a single acid/neon accent colour.
- broadsheet_hairlines: newspaper-style hairline rules with dense text columns.

Return ONLY a JSON object {image_name: {"cream_serif_terracotta": bool, "black_neon": bool,
"broadsheet_hairlines": bool}} with exactly one key per listed image and no other keys (the file name, e.g. "07.png"), no other text.
Then on a new line write 'VIEWED: <number of images you opened>'.
```

## What the runs showed

With the cap applied in code, the five-way scores were: plain Opus 8.18, Stitch 7.87, frontend-design 7.50, and Claude Design and Magic tied at 6.81. Time and cost pointed the same way:

| Route | Time | Turns | Cost |
|---|---|---|---|
| Plain Opus | 7.1 minutes | 34 | $1.61 |
| frontend-design (the skill was called) | 7.6 minutes | 53 | $1.86 |
| Stitch | 29.1 minutes | 100, with 29 Stitch calls | $3.62 |
| Claude Design | about 10 minutes | 9 human-driven | about $0.9 estimated |
| Magic | 10.1 minutes | 64, with 6 Magic calls | $2.30 |

Stitch spent much of its time waiting on generation. In the five-way check, plain Opus, Stitch and Magic all put their philosopher side in cream, serif and terracotta. Only frontend-design and Claude Design avoided every cluster in that first judging.

The Trove route read design guidance through the plugin's agents, while a hook blocked the books that held the bakeoff's own results. It refused 6 attempts. The route took 12.4 minutes and $3.02.

The six-way re-judge gave: plain Opus 7.94, frontend-design 7.69, Stitch 7.43, Trove 7.19, and Claude Design and Magic at 6.94. Re-judging moved scores by up to 0.5 and flipped some cluster answers.

Trust the six-way list: it is the later judging, under one shuffle. The top and the bottom held in both.

The case against the winner is real. In the six-way check plain Opus was flagged in three views: developer-dark, philosopher-dark and philosopher-light. So it fails the specificity test its own book-rules judge applies. Its book-rules score was 7.50 against a generic score of 8.38.

It won on overall score, not on distinctiveness. In the five-way scoring it scored 8.18 against Stitch's 7.87, from one run per route, and the two judges' overall marks were 9 and 7 for plain Opus against 8 and 8 for Stitch. Its page was also only 4 KB, which I read as almost no images or extra files: a light page, but a plain one.

I still read plain Opus as the winner. It led both judgings, at 7.1 minutes and $1.61 against Stitch's 29.1 minutes and $3.62. A specificity rule in the brief can address the cluster problem, while Stitch's cost and wait come with the tool.

What worked: a script that owns the cap, a count of what each judge opened, and a per-tool allowlist, though I added that only after a real project appeared in my account.

What did not: the winner still landed in a cluster, Stitch was slowest and dearest, Claude Design cannot run unattended, and Magic's free tier cannot generate. Looking up design rules live from Trove ranked 4th of 6 at about twice plain Opus's cost. Pasting the rule into the brief is the better trade.

What I cannot claim: each route ran once, so I do not know the run-to-run spread. The judges are models. Claude Design's cost is an estimate, and I never tested paid Magic or Stitch's official quota.

The baseline was also less plain than I thought: it still had design-related bundled skills loaded, though none was recorded as called.

## What I still use

I re-ranked my tool list from the evidence. It now starts with the Playwright check script, then my Trove design books as brief and judge, then frontend-design, then Stitch. Claude Design, my first pick on paper, is now fifth.

The method stayed. My design-site skill runs whole-site trials with the bakeoff's recipe, plain Opus, frontend-design and a binding DESIGN.md, and scores them with the same judges and the cap in code.

Stitch stayed as an optional lane, Claude Design is interactive only, and I dropped Magic's free tier. The bakeoff's plain-Opus page became the anchor.

Three later runs of 13 screens each scored 6.00, 6.25 and 5.37. Judged again beside them, the anchor scored 7.93, 7.93 and 8.13. None scored at least as well as the anchor, which is the bar a run must clear to replace it.

Full-site builds are not a straight comparison with a one-page bakeoff, but nothing since has beaten the plain page the bakeoff picked.

The skill's pipeline starts with this command. It is a pointer only, since you cannot run it without the skill:

```bash
~/.claude/skills/design-site/scripts/run.sh all
```

## Running your own bakeoff

**Freeze one brief.** Each route gets the same file, plus one line naming its tool.

**Probe each tool first.** Register each MCP server in your own terminal, so its key stays out of any transcript, and call one cheap tool.

**Fence every run before the first one.** One headless session per route, an empty folder, a budget cap, a sandbox that denies your home folder, a per-tool allowlist, and the delete tools denied by name.

**Check in code, then judge blind.** Same screenshots for every page, shuffled letters, judges asked only for scores and yes-or-no facts, caps applied in a script.

**Test your own harness.** Feed the metrics step a hand-made events file with a known cost, and the cap script one page in a cluster and one outside.

I started that evening with a ranking from blog posts and ended it with my number-one tool tied for last in the scores and the plain model on top. Before you pay for a design tool, give it and the plain model the same brief, and have blind judges score the screenshots.
