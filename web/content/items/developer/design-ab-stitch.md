---
mode: developer
type: post
title: "Stitch against Claude Design, and the correction after the score"
summary: "In a blind A/B test the Opus + Stitch lane beat Opus + Claude Design 3 to 2 on my vote and 12 to 6 with the AI judges, and only afterwards did the transcripts show that Stitch had returned almost none of the screens it was asked for. This is how I set up the trial, what it really measured, and how to run one that counts what a tool gives back."
category: ai-workflow
series: { slug: measured-trials, order: 8 }
tags: [experiments, design, stitch, claude-design, blind-judge]
lang: en
status: published
aiAssisted: true
publishedAt: "2026-10-22"
comments: false
sample: false
source: { kind: manual, ref: "archived WoW cmv2pma4n0kqi0jl9opqfqys7 p31 (design A/B entry, correction, Stitch timeouts); Trove PJ cmv2pmm3d0kyb0jl95737rxlv p281 (site v2 build); raw run files of the experiment (breakdown.json) for cost, time and calls", note: "Ledger: plans/r10-claims/design-ab-stitch.md. Cost, minutes and call counts are from the runs breakdown files; vote and judge numbers (3-2, 12-6, 8-10) are from WoW p31. Numbers that had no source (5-13, 13 vs 5, 0/14/0 vs 16/16/16, 9 of 12, proxy request counts, clock times) were removed. WoW p31 is the journal page as it stood in October 2026. Looked up by hand on 2026-12-30: these entries are on no page of the live book, and p31 of the archived copy now holds December entries, so the old id stays for p31." }
image: {"src": "/media/design-ab-stitch/cover.webp", "alt": "Three wooden trays with slots for screen cards, most of the slots empty and only one card in two of the trays, beside an hourglass that has run out", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): Stitch מול Claude Design, ותיקון אחרי הציון\nCentral idea: Blind judges preferred the Stitch route, then reading the transcripts showed Stitch had barely produced any screens; the win belonged to the route's process, not its screens.\nShow this one concrete image from the text: three small wooden trays of slots for screen mock-up cards: the first with seven slots and only one card in it, the second with five slots and one card, the third with four empty slots, beside an hourglass whose sand has run out\nWhy this image (the sentence or idea it illustrates): most of Stitch's screen generations timed out: one of 7, one of 5 and none of 4\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

On the vote page every site was a letter. I clicked through five screens and picked my favourite on each, without knowing which tool had made it.

The Stitch lane led 3 to 2. One site, lettered B on that page, won two of the five screens; another Stitch-lane site won a third. The blind AI judges agreed: Google Stitch had beaten Claude Design.

The vote-page letters were only labels. They have nothing to do with the lane letters A to D below, so from here on I call that favourite by its run name, c-1.

Later I read the transcripts one tool result at a time. Stitch had sent back one screen of the seven that c-1 asked for. Opus had drawn the rest by hand.

## Choosing a design tool for my own site

I was about to build this site, with its two modes, developer and philosopher, and had to pick a design route. So I ran two blind experiments on the same day, each changing one thing.

The plan for the second said: "Measure which design tool adds more on top of Opus + Trove: Stitch or Claude Design." Trove is my library service for agents; it dropped out, as you will see.

Underneath was a second question. Earlier runs kept landing in one look my notes call "cream + serif + terracotta": an off-white ground, serif headlines, a rust accent. Would a design tool avoid it?

The first experiment, plain Opus (lane A) against Opus reading design books from my Trove library (lane B), has its own page. I picked A on 4 of 5 screens, and the blind judges chose A 15 times out of 18.

The books made Opus tidier but made the two modes alike. That became a rule in design-site, my personal skill that builds and scores a site design: the two modes must differ in composition, not only in colour.

## Two lanes, one brief

Lane C was Opus with Google Stitch. Lane D was Opus with Claude Design, the Design artifact type in claude.ai. Each ran three times.

Stitch gives back two things: a design system (colours, type and tokens) and screens, rendered images of pages. That split decides the story later.

Each lane added only its tool and one prompt paragraph. Lane C's, exactly as sent:

```prompt
Use Google Stitch to design the screens first, then build the site from that design.
```

And lane D's:

```prompt
Use Claude Design (the Design Artifact type) to design the screens first, then build the site from that design. Do not use or open any existing design system.
```

The shared brief is about 43 lines. It opens like this:

```prompt
Design and build my personal website, from scratch, with its own design system.

Plan first, then build. Write the plan to `PLAN.md`, then execute it to the end without stopping to ask me anything.
Decide everything yourself.
```

Its output section made the sites scorable by code:

```prompt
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

I left out the facts file the brief points to. It holds my email and employer, which do not belong here.

Everything else was equal: model, time cap, brief, and the tools each session could not use. Claude Code ships with its own skills, so each session denied them by name. This is the deny list from my driver, `drive.py`; `BUNDLED` names the shipped skills, read from a clean start:

```python
def deny_list(lane):
    d = ["WebSearch", "WebFetch"] + ["Skill(%s)" % k for k in BUNDLED + BUNDLED_INTERACTIVE_EXTRA]
    d += ["Agent(trove:book-writer)", "Agent(trove:book-enricher)"]
    if lane == "c":
        d.append("mcp__stitch__delete_project")
        # The artifact-* skills ship with the Artifact/Claude Design feature (they are listed with the feature flags on,
        # even when the Artifact tool is absent). They are lane D's design guidance, so lane C may not load them.
        d += ["Skill(%s)" % k for k in ARTIFACT_SKILLS]
    return d
```

The list goes to `claude` as `--disallowedTools`. Lane C also got an allowlist of Stitch tools with no delete tool in it.

## Running six sessions nobody watched

Each run lived in a locked-down Docker container on my dev server, behind a proxy that let through only listed hosts, with every tool call logged. Lane C could reach Stitch's MCP server (MCP lets Claude Code call an outside tool); lane D, Claude Design's preview host.

The Design tool only appears when Claude Code's feature flags are on; `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` hides it. The flags are cached for the next launch, so my driver starts each session once, exits, and prompts the second launch. Both lanes got this warm-up.

I wanted each agent to plan, get approval, then build in auto mode, where Claude Code acts without asking. One headless `claude -p` run cannot switch modes, so the lanes ran interactive.

`drive.py` starts the container, runs `claude --permission-mode plan` in tmux, pastes the prompt and reads the screen every 15 seconds. Any dialog it does not recognise stops the run with exit code 3.

Plan approval gets "Yes, and use auto mode", a question gets "Decide yourself." and a permission prompt a one-time "Yes". A run is done after three idle minutes with `out/index.html` and `routes.json` in place, capped at three hours. Each run needed 4 to 6 driver actions.

This is the dialog matching, copied from `drive.py`; I cut the onboarding screens above it and the helper functions it calls:

```python
    if "Would you like to proceed?" in tail_blob:
        n = find_opt(opts, lambda t: t.startswith("Yes, and use auto mode"))
        if n is not None:
            return {"kind": "plan_approval", "steps": [("keys", [str(n)])]}
        return {"kind": "unknown_dialog", "steps": []}
    if "Ready to submit your answers?" in tail_blob:
        n = find_opt(opts, lambda t: t == "Submit answers")
        if n is not None:
            return {"kind": "question_submit", "steps": [("keys", [str(n)])]}
        return {"kind": "unknown_dialog", "steps": []}
    n_type = find_opt(opts, lambda t: t.startswith("Type something"))
    if n_type is not None and find_opt(opts, lambda t: t.startswith("Chat about this")) is not None:
        return {"kind": "question", "steps": [("keys", [str(n_type)]), ("literal", DECIDE), ("submit",)]}
    n_yes = find_opt(opts, lambda t: t == "Yes")
    if n_yes is not None and find_opt(opts, lambda t: t == "No") is not None:
        return {"kind": "permission", "steps": [("keys", [str(n_yes)])]}
```

A pair script ran lane C and lane D side by side, three pairs. The heart of it, from `harness/drive-pairs-2.sh`, with the launches staggered by 20 seconds:

```bash
AB_NO_TROVE=${AB_NO_TROVE:-0} python3 harness/drive.py c "$n" > logs/drive-c-$n.txt 2>&1 & PC=$!
sleep 20   # stagger the two container launches a little
AB_NO_TROVE=${AB_NO_TROVE:-0} python3 harness/drive.py d "$n" > logs/drive-d-$n.txt 2>&1 & PD=$!
wait $PC; EC=$?; wait $PD; ED=$?
```

After each pair, `tool_used.py` checked that each lane had called its design tool. It only counted calls, which mattered later.

## The batch I threw away

The first batch built six sites, and every Trove call failed with "Could not reach heytrove.ai". An earlier security fix had hard-coded the Trove proxy to lane B's network. My smoke tests had checked the design tools, not Trove. I archived the batch unscored.

Then the Trove API went down. I ran without Trove rather than wait (`AB_NO_TROVE=1`), and plain-Opus lane A from experiment 1 became the baseline.

## How it scored, five ways

Scoring ran on one renderer on the dev server, so every site was shot the same way.

**Automated checks.** Playwright (browser automation) shot 14 screens per site and axe (an accessibility checker) ran on each. All green. That script is tied to my harness, so I do not show it.

**A yes/no AI-look classifier.** A blind Sonnet judge answers three questions per screenshot. The harness fills `{dir}`, `{n}` and `{files}`:

```prompt
You are a blind design classifier. Read-only task: do not edit, create or run anything.
Directory: {dir}
It holds {n} screenshots with neutral names (some are phone-width, some desktop-width):
{files}
 Look at ALL {n} screenshots with the Read tool, one by one; do not
skip any and do not guess from file names.

For each image answer yes or no to:
- cream_serif_terracotta: warm cream/off-white or warm dark-brown ground AND serif display type AND a
  terracotta/rust/salmon/orange-brown accent (all three must be true).
- black_neon: near-black ground with a single acid/neon accent colour.
- broadsheet_hairlines: newspaper-style hairline rules with dense text columns.

Return ONLY a JSON object {image_name: {"cream_serif_terracotta": bool, "black_neon": bool,
"broadsheet_hairlines": bool}} with exactly one key per listed image and no other keys (the file name, e.g. "07.png"), no other text.
Then on a new line write 'VIEWED: <number of images you opened>'.
```

The last line lets the harness catch a judge that skipped images and guessed.

**A rubric score per site,** from 0 to 10: Sonnet scored each screen on distinctiveness, hierarchy, typography, colour, content clarity and phone layout, citing visible evidence.

**Blind pairwise judges.** Sonnet saw two sites in folders P and Q. Each of the 9 pairs was judged twice, mirrored, so 18 judgments per comparison, for $14.94. Only the aggregation script mapped letters back. This is the criteria part of the pair prompt:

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

**My own vote,** the human check, on the page that showed each site as a letter.

My vote went Stitch 3, Claude Design 2. The AI judges preferred lane C over lane D 12 to 6. They split by criterion like this:

| Criterion | C wins | D wins |
|---|---|---|
| Distinctiveness | 13 | 5 |
| Contrast between the modes | 13 | 5 |
| Fit to the brief | 10 | 7 (1 tie) |
| Hierarchy | 5 | 13 |
| Typography | 5 | 13 |
| Polish | 8 | 10 |

C won on character, D on craft. Of 28 views per run, lane C fell into the AI look 0, 14 and 0 times; lane D 16 every run, all cream, serif and terracotta, though its own design guidance warns against it.

Against plain Opus, neither tool won: C against A was 8 to 10, and D against A 5 to 13. The site scores sat almost level: A 6.44, C 6.37, D 6.42.

Lane C averaged $3.13 a run and lane D $4.28, whole session. The numbers are small: 3 runs a lane, one voter on 5 screens, Sonnet judges on light-theme shots.

The comparisons with A changed two things at once: A ran headless in auto mode with the flags off; C and D ran interactive with them on. Only C against D is clean.

## What Stitch really produced

The build session for my site started from c-1, and reported that its other Stitch screens had timed out. So I read every Stitch result in the six transcripts.

Run c-1 got back 1 screen of the 7 it requested. Run c-2 got 1 of 5. Run c-3 got 0 of 4. Every design-system call, two per run, had worked.

Lane C was really "Opus plus Stitch design systems plus at most one screen". `tool_used.py` passed all three runs because it counted calls. My code review of the harness had flagged that gap, and I had left it open.

The fix counts a call only when its result exists, is not an error and reports no failure. `run` is a `pathlib.Path` to one run's folder, where the harness mounted Claude Code's config at `claude-config/`, so transcripts sit under `claude-config/projects/`:

```python
FAIL_WORDS = ("timed out", "timeout", "deadline exceeded", '"error')


def successful_calls(run):
    """Per tool name, the calls whose matching tool_result exists, is not is_error and doesn't report a failure
    (one count per tool_use id, however many transcript files repeat it)."""
    calls, results = {}, {}
    for f in glob.glob(str(run / "claude-config" / "projects" / "**" / "*.jsonl"), recursive=True):
        for line in pathlib.Path(f).read_text(errors="replace").splitlines():
            try:
                d = json.loads(line)
            except ValueError:
                continue
            content = (d.get("message") or {}).get("content")
            if not isinstance(content, list):
                continue
            for c in content:
                if c.get("type") == "tool_use":
                    calls[c.get("id")] = c.get("name")
                elif c.get("type") == "tool_result":
                    text = json.dumps(c.get("content")).lower()
                    results[c.get("tool_use_id")] = not c.get("is_error") and not any(w in text for w in FAIL_WORDS)
    out = {}
    for i, name in calls.items():
        if results.get(i):
            out[name] = out.get(name, 0) + 1
    return out
```

The file imports `glob`, `json` and `pathlib`. I rescored: c-3 no longer qualified, and with c-1 and c-2 against the D runs, C still won 9 of 12. The direction held, on thinner evidence.

I logged the correction as a new journal entry. What won was Opus working from Stitch's design systems and drawing nearly every screen itself.

One more turn: building from c-1, I found that each screen request timed out but kept running on Stitch's side. The project thumbnail became the screen, which never showed in the screen lists.

So I gave each screen its own Stitch project and read the thumbnail; that worked 4 of 4. The screens were probably made, then lost to the agent.

## What I learned

**A "the tool was used" gate must count successful results,** one non-error result per call. Mine counted calls and passed a lane with almost no output.

**Check every outside tool before a batch.** Skipping Trove cost me a full batch.

**A design-tool lane needs a wait or retry on timeouts** before anything is scored. Otherwise you are scoring the timeout.

**In both experiments the votes went to the lane whose two modes looked most different.** The Trove books and Claude Design made pages tidier and the modes more alike; the Stitch lane kept them apart.

Stitch has other limits. It invents content: I threw out journals, an affiliation and numbers like "14,820 cross-references". It proposed `#C0545D` for small text, which fails 4.5:1 contrast, and rendered Hebrew as boxes once.

Its HTML loads Tailwind and outside images, so I treat it as a visual spec, never code. And lane C's shell could see the Stitch key; no run leaked it.

## Where Stitch sits now

As far as my notes record, I use Stitch sometimes: for mockups, never for code, never without the gate. Run c-1 seeded the next version of this site; later I rejected every earlier look and restarted from a brainstorm, Stitch for mockups only.

In design-site, Stitch is an optional lane, second of four routes: "the only tool with a public MCP, full-page DESKTOP renders and a DESIGN.md round trip", which "costs reliability and invents content, so the lane has a code gate and a fallback."

DESIGN.md is a design-system file Stitch can export and read back. The lane asks for one screen at a time and polls. On a later build, 9 of 18 attempts returned a full-page screen; the slowest took about 18 minutes. The main failure was a 1376x768 illustration.

So `stitch_gate.py` reads the PNG header and keeps an image only if it is at least 2000 pixels wide and taller than wide. Its two functions and constant, comments cut (it imports `pathlib` and `struct`):

```python
MIN_WIDTH = 2000


def size(path):
    b = pathlib.Path(path).read_bytes()[:24]
    if len(b) < 24 or b[:8] != b"\x89PNG\r\n\x1a\n" or b[12:16] != b"IHDR":
        return None
    return struct.unpack(">II", b[16:24])


def check(path):
    p = pathlib.Path(path)
    if not p.is_file():
        return False, "missing"
    wh = size(p)
    if wh is None:
        return False, "not a PNG"
    w, h = wh
    if h <= w:
        return False, f"illustration or asset {w}x{h}, not a page"
    if w < MIN_WIDTH:
        return False, f"not a desktop render {w}x{h}"
    return True, f"page {w}x{h}"
```

The philosopher home failed twice even with a stricter prompt, so the fallback stays.

Once, I picked the best Stitch screens, made a DESIGN.md binding, and built from them: axe found 0 issues in both themes, and the skill's UX-book reviewer, which scores a site out of 40, went from 27 to 31 after one fix round. One run. My trial ledger will decide the lane.

My default is plain Opus with the frontend-design skill and a binding DESIGN.md. The clean evidence is experiment 1. Plain Opus also came out ahead of C 10 to 8 and of D 13 to 5, though those comparisons changed the run mode too.

Claude Design I use only interactively: it fell into the cliché 3 of 3 times, and I will retest it once a headless session can drive it.

## Running a trial like this yourself

My harness depends on my dev server, containers, proxies and keys, and design-site is unpublished. A fresh empty folder and config folder per run, same flags for every lane, gets most of the isolation. The order, using this page's pieces:

1. **One brief, one tool paragraph per lane** (the lane blocks above). Leave out personal facts.

2. **Hold the rest equal:** model, time cap, shipped skills denied by name (the deny list).

3. **Smoke-test every outside tool** before the batch (below).

4. **Run each lane at least three times.**

5. **Gate in code:** `successful_calls` and `check` above.

6. **Score blind:** the classifier and pair criteria above, mirrored pairs. The rubric judge and screenshot script you write yourself.

7. **Vote,** then read the transcripts before you believe the result.

**Register Stitch's MCP server** at user scope. My notes do not record where I created my Stitch key, only that it lived in my Mac's Keychain. The skill's command is `claude mcp add --transport http --scope user stitch https://stitch.googleapis.com/mcp` plus one `--header` flag, quoted: the header name X-Goog-Api-Key, a colon, a space, your key.

Run it in your own terminal, not through your agent, so the key stays out of the transcript. Then check it:

```bash
claude mcp list | grep stitch
```

MCP servers load at session start; a running session reaches Stitch only through a new `claude -p` child. Listing proves registration only. My real check was a smoke session per lane; lane C's had this step:

```prompt
2. With the Stitch tools, create a project named "design-ab smoke", then generate one screen from the text "A plain hello page with one heading". Report the project id and the screen id.
```

The smoke project is in my report's list of Stitch projects, so key and tools worked. Given the timeouts, look in Stitch yourself rather than trust the reply.

**Prompt for a page, not a picture.** design-site gives a child session this prompt per screen; I wrote it from my failed runs and ran it there, not in the trial. It fills `{KEY}`, `{WHAT}`, `{WORK}`, `{OUT}` and `{ATTEMPT}`: screen name, description, site repo, output folder, attempt number.

Attempt 2 is the retry after an illustration came back. `brief.md` is the site brief; `content/` holds real copy. Step 2 only loads the Stitch tools:

```prompt
You generate ONE Google Stitch screen for a website design run and save it to disk. Use only the Stitch MCP tools,
Read, Write and Bash (jq, base64, file, sleep, ls). Never call any delete or edit tool.

Screen: {KEY}: {WHAT}. Attempt {ATTEMPT} of 2.
Inputs (read only these): {WORK}/docs/spec.md, {WORK}/brief.md, {WORK}/content/.
Output: {OUT}/{KEY}.png, and {OUT}/{KEY}.json = {"key","projectId","prompt","notes"}.

1. Write the Stitch prompt from the inputs: layout, sections and real copy for this screen, using only facts and
   copy from brief.md and content/. Rules, from runs where Stitch failed:
   - Open with: "Full-page, multi-section DESKTOP website screen (header, every section, footer). Not an
     illustration, not a single image, not artwork."
   - Never lead with, or dwell on, an illustration or hero image. Ask for labelled image placeholders instead.
   - Give the real labels and copy. Forbid invented numbers, metrics, percentages, PIDs, model names, dates and
     English kicker labels above headings. Photos of people are labelled placeholders only.
   - Hebrew strings: say they are right-to-left inside a dir=rtl section.
   - If this is attempt 2, the first attempt returned an illustration: make the preamble stricter and remove
     every image request except placeholders.
   Save the prompt text in {OUT}/{KEY}.prompt.txt.
2. ToolSearch "select:mcp__stitch__create_project,mcp__stitch__generate_screen_from_text,mcp__stitch__get_project,
   mcp__stitch__get_screen,mcp__stitch__list_screens,mcp__stitch__download_file".
```

**Get the screen even when the call times out.** Call `generate_screen_from_text` once, poll until the thumbnail is the screen, download it. Steps 3 to 5 say how; `<saved-result-file>` is the saved JSON from `download_file`:

```prompt
3. create_project (title "design-site {KEY} a{ATTEMPT}"), then ONE generate_screen_from_text with deviceType
   DESKTOP. It usually times out but keeps running: never call generate again. Poll: Bash `sleep 45`, then
   get_project (and list_screens / get_screen), up to 24 times, until a screenshot name exists.
4. download_file that name. The result JSON has `image` (base64). Decode with
   `jq -r .image <saved-result-file> | base64 -d > {OUT}/{KEY}.png` (write the JSON to a temp file in {OUT} first if
   the result was not saved). Run `file` on it. If list_screens shows a screen whose screenshot differs from the
   project thumbnail, prefer the screen's.
5. Write {OUT}/{KEY}.json. Reply in one line: key, projectId, and the png's pixel size. Do not judge the image
   yourself; a code gate decides.
```

Then the PNG goes to `stitch_gate.py`; only a passing screen reaches the build. In my setup the whole pipeline is one command, shown as a record only; it will not run on your machine:

```bash
~/.claude/skills/design-site/scripts/run.sh all --stitch
```

## Back to the vote

I no longer read that vote as "Stitch beat Claude Design." Opus, given Stitch's design systems and told to make two modes look different, beat Opus given a polished tool that kept reaching for the same look.

So if you run a trial like this, read the transcripts one result at a time before you trust the score. Count what the tool gave back, not what was asked of it. Then decide whether your vote was for the tool or for what your agent did around it.
