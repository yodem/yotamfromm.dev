On 2026-08-25 I read my library's numbers from the command line and found that 12 of my 15 manuscripts had never changed since the day I created them.

Every one of them was marked `[auto-update]`. Their instructions loaded into every session. Across 42 sessions, 27 of which read from the library, almost nothing had been written back.

The lesson holds for any notes you keep for coding agents: check when each note was last written, not what the config says, and give the end of a task its own step. Trove itself is a hosted product; my Professional plan caps the library at 200 items, and self-updating manuscripts need a paid plan.

## Why I keep a library for agents

I follow four AI communities, and they produce more links, threads and claims per week than I can read. I adopted Trove so that a passing message would become a filed entry a later agent could find. The audit showed that only half of that worked: agents read the library and almost never wrote back.

Trove (formerly CandleKeep) is a hosted document library that coding agents read from. Four parts matter here.

**Books** are paginated with a table of contents, so an agent reads the contents and pulls only the pages it needs.

**Shelves** are curated sub-libraries. A project's shelf biases which books the librarian ranks first.

**Manuscripts** are the write side: long-lived documents that agents maintain, each with a charter of audience, topics, acceptance criteria and authoring instructions.

**The librarian and the readers** do the reading. The librarian picks books from my library and the marketplace without reading their pages (it opens at most three tables of contents) and returns a reading list; one reader per angle then reads the pages and cites them.

For a while my notes also lived in an Obsidian wiki beside Trove. On 2026-10-10 the personal notes moved into Trove's domain books, and on 2026-11-04 I retired the vault itself: its hooks, scripts and settings moved into a shared skills repo, and my personal wiki is Trove only. Work notes live in a separate store. The first hook that blocked a write into the wrong one was retired on 2026-11-03; today a narrower guard refuses a write from my personal account into my work repos, and the rest of the split I check myself.

## Measuring before trusting a feature

The audit started because Trove shipped project shelves. Before relying on them, I read the account from the CLI: items, shelves, manuscripts, and `trove value`, the report of pages read per session and per book.

The new feature did nothing on my account. 122 of my 180 books, 68%, sat on no shelf, and there were zero project shelf manifests under `~/dev`. The library held 179 items against its 200-item cap.

My shelves had been shaped by format: Critical edition, Monograph, Reference work, Primary source. That told the librarian nothing about which project a book served.

Then I found the detail that decided the redesign: a project manifest is seeded from exactly one cloud shelf, and syncing lets the manifest own that shelf. So a format shelf can never be a project manifest, and hand-editing a manifest to pull from a second shelf silently rewrites the cloud shelf on the next sync.

So I redrew the shelves along project lines.

1. **Twelve project shelves.** All 122 orphaned books were assigned; unshelved went to 0 of 180.
2. **Two renames** of shelves with typos.
3. **Thirteen manifests,** one per project, left uncommitted for review.
4. **Library rules** in my global CLAUDE.md.

A project shelf lives in the repo as `.trove/shelf.json`. These are the shelf commands from my Trove skill; `<project>` is the repo name, `<slug>` a shelf's short name, `<shelf>` the shelf to add to and `<id>` a book's id:

```bash
trove shelf list
trove shelf current
trove shelf use <slug>
trove init --name "<project>"
trove shelf add <shelf> <id>
```

## Why the manuscripts froze

The agent had the instructions in its context every session and still wrote nothing. A clearer goal could not help, because the agent already knew it. What was missing was a step at the moment the work ends.

I wrote it into my register, a list of lessons I keep as rules, as entry RET-11: "an [auto-update] knowledge base that has not moved since its creation date is a broken mechanism, not an empty topic — check write timestamps, not config."

**First, a procedure in CLAUDE.md.** A sequence replaced the stated goal. This is the rule in my shared CLAUDE.md, with its last sentence, which routes work notes to their own store, cut:

```prompt
- **Manuscripts marked `[auto-update]` are maintained at task completion without asking.** For a durable
  insight: `trove ms list` → `trove ms show <id>` (read its instructions) → give the `trove:book-writer` agent
  the section and its exact text, nothing dated → post a one-line notice.
```

The notice is one line in the agent's reply. A manuscript and its book have different ids; `trove ms show <id> --json --no-session` prints the book's id as `itemId`, which the writer agent needs.

**Second, a Stop hook.** If a session read the library but wrote nothing back, the hook blocks the end of the session once and tells Claude why. This is the whole file below its docstring, from my skills repo at `~/.claude/skills/machine/config/hooks/manuscript-nudge.py`:

```python
import json
import re
import sys

try:
    d = json.load(sys.stdin)
except Exception:
    sys.exit(0)

if d.get("stop_hook_active"):
    sys.exit(0)

tp = d.get("transcript_path")
if not tp:
    sys.exit(0)
try:
    t = open(tp, encoding="utf-8", errors="ignore").read()
except Exception:
    sys.exit(0)

used = re.search(r"\b(?:ck|trove) (items (read|toc)|marketplace|shelf)\b", t)
wrote = re.search(r"\b(?:ck|trove) (ms |items (append|put|create|edit))|"
                  r'"subagent_type"\s*:\s*"trove:book-writer"', t)
if used and not wrote:
    print(json.dumps({
        "decision": "block",
        "reason": (
            "The library (trove, formerly ck) was read this session but no manuscript was "
            "updated. If the task produced a durable insight, read the book's guide (`trove ms list` -> "
            "`trove ms show <id>`), start the Agent tool with subagent_type trove:book-writer and give it the book, the "
            "section and the exact text (no dated entry; never write to Trove yourself), then post a one-line notice. "
            "If nothing durable came out of it, say so in one line and stop."
        ),
    }))
sys.exit(0)
```

When Claude Code is already continuing because of a Stop hook, it sets `stop_hook_active`, and the hook lets the session end, so it cannot loop. The pattern still matches `ck`, the CLI's name before the Trove rename, so an old command in a transcript counts too.

This is its registration in `~/.claude/settings.json`, where `~/.claude/hooks/manuscript-nudge.py` is a symlink to the file in the skills repo. I removed a second Stop entry, the `/close` reminder described below, and the rest of the file, and wrote `~` for my home directory:

```json
{
  "hooks": {
    "Stop": [
      {
        "matcher": "",
        "hooks": [
          {
            "type": "command",
            "command": "python3 ~/.claude/hooks/manuscript-nudge.py"
          }
        ]
      }
    ]
  }
}
```

This is the message Claude receives when it fires:

```prompt
The library (trove, formerly ck) was read this session but no manuscript was updated. If the task produced a durable insight, read the book's guide (`trove ms list` -> `trove ms show <id>`), start the Agent tool with subagent_type trove:book-writer and give it the book, the section and the exact text (no dated entry; never write to Trove yourself), then post a one-line notice. If nothing durable came out of it, say so in one line and stop.
```

A hook that forced a write every time would fill the books with noise. This one accepts "nothing durable" as an answer.

## Closing a task into the right book

Later I gave the end of a task its own skill, `/close`. It collects every turn where I corrected it or gave a rule so each is filed or skipped with a reason, decides whether anything durable happened, sets the right section of a current page to what is true now, through a single writer agent and with no journal, dated entry or changelog, records the session as one row in a work ledger, updates the issues the session worked on, and verifies. My work account closes with its own skill, `/sefaria-close`, into the team's wiki, so these manuscripts hold personal work only.

The check exits non-zero when nothing was saved, and a TaskCompleted hook refuses to let the session's `close: verify` task finish unless the last verify passed. `close-session` and `/close` are my own and cannot be installed; this is a record. `<finish_file>` is the file the first command names:

```bash
close-session start --skill close --json
close-session finish <finish_file>
close-session verify --replay
```

The personal part of the script's own description of verify:

```text
Every write of the
session left a route in the save manifest: book, page title and the text the page must hold. Verify finds that
page by its title in the book's table of contents, reads only it, and checks place and format. 1 not saved or
WEAK (nothing was written)
```

There was also a budget problem. My plan allows one active manuscript per book, and each owns a book that counts toward the 200-item cap. Per-project manuscripts were eating it.

So I consolidated into seven domain books, from Plugins to Engineering Practice, each with one manuscript. Today there are six, edited in place with no Journal or Changelog pages, and recordings, raw sources and removed books are files on my dev server, not Trove pages. On 2026-10-12 that took the account from 181 items to 114. By 2026-10-27 it was back at 200 of 200; on 2026-11-18 `trove auth whoami` reports 157 of 200, so the cap is a limit I have reached, not a quiet one.

To let agents write to a manuscript without asking, where `<id>` is the manuscript's id:

```bash
trove ms update <id> --auto-update --no-session
```

## How the librarian reads

In Claude Code, Trove's plugin adds agents for reading and writing books. Two do the reading, `trove:librarian` and `trove:item-reader`, and my Trove skill tells the session when to call them. This is the librarian's prompt as the skill writes it, with the Agent call's other fields removed; the bracket is the skill's slot for the task context:

```prompt
prompt: "[Provide full task context — what the user wants to build/fix/change,
what you learned about the codebase during exploration, what technologies and
patterns are involved, what decisions need to be made.]

List all available books (library + marketplace) and tell me which ones
are relevant to this task."
```

It returns a reading list grouped by angle: book ids, titles and page ranges. The skill then starts one reader per angle, all at once, each with only its angle's books:

```prompt
Read these specific books for guidance on [angle name]:
[paste ONLY this angle's entries — book IDs, titles, chapter/page ranges]

RESEARCH_INTENT: [what you need to learn from THIS angle for the plan]
Focus on actionable patterns, best practices, and pitfalls."
```

Outside plan mode, a ledger decides whether to call the librarian at all: a block the plugin puts in context at session start, one row per narrow topic with the last search's outcome. A hit sends one reader straight to its book, a recent miss skips the library, and a new topic goes to the librarian. My cap on top: one librarian per task, one reader per angle.

## How research gets in, and how it comes back

Research enters through two intakes. `ai-radar` is my own unpublished skill, so that part cannot be rebuilt from the page. `/learn` is the public [learn-toolkit](/developer/projects/learn-toolkit) plugin.

**`ai-radar` for recommendations.** Each claim from those communities is weighed by a tier, from T0 (my own test) to T5 (marketing), by the number of independent sources, and by a ring, as on a technology radar: adopt, trial, assess, hold. It only proposes changes; when it once applied them itself, single unverified opinions became enforced config. It also files knowledge, such as docs and guides, as full pages in the matching book and chapter, and a script keeps each register page under Trove's 20,000-byte page limit before a row is written.

**`/learn` for subjects.** The plugin researches a subject with one subagent per backend, one of them reading my Trove library, and offers to file the findings into a Trove field-research book. My own rule adds two more exits for a subject worth keeping, so it lands in three places: an agent-readable Trove book, a chapter page in the matching personal domain book, and the raw capture as a file on my dev server. One-off curiosity stops in a local research folder.

Research flows back through the project shelf at session start, and through a nightly capture job I built on 2026-10-21. It wrote pages from my session transcripts, calendar and live setup, titled with "(auto)": a current-state page per project, monthly journals, a "start here" index and a restore runbook.

Only the Mac ran the writer, page by page with a version check. Two scanners gated each write, the job's own redactor and gitleaks, a secret scanner; if either failed, the write was refused.

The test was whether an agent with only the CLI could pick up my work. The repo's script runs a fresh Claude session with only `trove` allowed and this system prompt. In the real file `<book-id>` is my book's id; use your own start page's id:

```prompt
You have no files and no memory of Yotam's work. Your only source is his personal Trove library through the trove CLI (trove items list / toc / get <id>:<page> / read). Start from the page titled 'PJ · Start here — every project and its current-state page (auto)' in the book 'Personal · Projects & Journals' (<book-id>). Answer from what you read, and name the Trove pages you used.
```

One of the three questions it asks:

```prompt
Explain to a new collaborator how Yotam's herdr setup connects the Mac to the dev server: hosts, config files, how executors run there.
```

All three were answered correctly. The suite had 130 tests, a re-read of all 63 "(auto)" pages found no secrets and none missing, and an unchanged re-run wrote 0 pages. The repo is private, so this dry run from its plan is a record; it changes nothing:

```bash
python3 -m trovelife.capture --dry-run --limit 5
```

The redactor was the weak part. I built the job in one session with six review rounds. In the first five, the critical findings went 2, 5, 2, 3 and 0: through the first four, each patch to the regex redactor opened the next hole, so I changed the approach. The new redactor removes shell commands, config lines and code before a message is summarised. The sixth round found 0 critical, 0 high, 7 medium and 8 low findings.

I paused the Mac writer on 2026-10-21 until a review comes back clean. My notes do not say whether the 7 medium findings must be closed first, and no later review is recorded. On 2026-11-18 the job's launchd file is still the paused copy and no capture job is loaded on the Mac, so the writer stayed off; I ended the job on 22 December 2026, and my books keep no journals now.

## Which model reads the pages

Reading is where the cost is: a research question can run to about a million tokens, almost all of it readers reading pages. To choose the reader model, I built a benchmark on 2026-10-02 that fixes the librarian's reading list and replays it to each model, so only the reader changes.

I fixed the rule before running it: the cheapest reader within 3 points of Sonnet on verified quotes, with at least 90% of its coverage and at most half its cost, wins.

Over 5 questions, 2 of them in Hebrew:

| Reader | Verified | Cited correctly | Coverage | Cost |
|---|---|---|---|---|
| Sonnet | 56.3% | 99.0% | 72.9% | 1.00x |
| Haiku | 67.7% | 87.8% | 80.0% | 0.67x |
| Gemini 3.8 Flash | 72.6% | 98.4% | 91.0% | 0.54x |

I kept Sonnet. Gemini missed only the cost bar, at 0.54x against a limit of half. Haiku missed it too, at 0.67x, and cited correctly 87.8% of the time against Sonnet's 99.0%.

Sonnet's low verified rate came from missing citations, not wrong quotes: a citation rule cut its uncited quotes on the research question from 38 of 69 to 12 of 64. So I now report cited-and-verified and the uncited share apart.

I also had to lock the readers to read-only: without a command guard, a reader ran the real `trove` CLI by its full path. These commands from the benchmark's private README are a record. `<qid>` is a question id:

```bash
uvx pytest tests -q
python3 run.py librarian smoke
python3 report.py --no-smoke
python3 run.py verify <qid> --arm X --details
```

## Where it gave less than it took

In a blind design experiment, three runs per setup in locked-down containers, I compared plain Opus with Opus plus the Trove plugin. I picked plain Opus on 4 of 5 screens, and AI judges went 15 to 3 for plain.

Trove gave polish and avoided the AI look, but it flattened the difference between the site's developer and philosopher sides. It also cost twice as much. Pasting the one rule that mattered, the specificity rule, into the prompt did the same job for half, so I took design from elsewhere. Since then my design skill has gone back to Trove in a narrower way: a guidebook book of design rules, "Website Guidebook · design-site", is refreshed into every build, and the skill's research stage can read design books before it proposes options.

## Do I still use it

Yes, every day, on engineering practice and my own projects. My global rules call Trove the primary research library: consult the project shelf when the task touches its topics, stay silent otherwise. Writes are for real change only: an architectural decision, a new project, a stack change, or when I ask.

In the 30 days to 2026-11-18 the library served 177,207 pages across 41 tracked sessions and 153 books, and 75,320 more reads happened outside tracked sessions. The share of sessions that read content went from 53% in an earlier check, to 64% at the 2026-08-25 audit, to 75% at a later check, and now to 46%, 19 of the 41. That is a drop, and I have no measurement of its cause.

Five of the seven domain books changed in the past week, against 12 of 15 frozen on the audit day. The other two were last updated on 2026-11-04, Archives, which has no auto-update, and 2026-10-21, Jewish Studies. The hook's tests pass, 5 of 5. A book's update time also moves when a script writes to it, so this shows the books are moving, not that every entry came from a session. I have no count of how often the hook fired.

## Setting it up yourself

These are the commands my Trove skill runs. Install the CLI:

```bash
curl -fsSL https://heytrove.ai/install.sh | sh
```

Sign in with a link. Run the first line, open the link it prints, approve it, then run the second:

```bash
trove login --start --json --no-session
trove login --finish --json --no-session
```

See which agents have Trove, and turn it on for one, here Codex:

```bash
trove setup --status
trove setup --enable codex
```

For Claude Code, write `claude-code` in place of `codex`; that installs the plugin with its librarian and reader. The other valid names are `cursor`, `github-copilot`, `gemini-cli` and `grok`.

Read the way the librarian does: list, open a contents page, then read a page range. `<id>` is a book's id and `<range>` a span of pages such as 7-9:

```bash
trove items list --json --no-session
trove items toc <id> --no-session
trove items read <id> --pages <range> --no-session
```

Create a shelf for the project, make it active, and add books to it. `<name>` is the shelf's name, `<slug>` the short name the create command prints, and `<book-id>` a book's id:

```bash
trove shelf create "<name>" --no-session
trove shelf use <slug> --no-session
trove shelf add <slug> <book-id> --no-session
```

Give a book a manuscript with the call my Trove skill makes for a project book. `<itemId>` is the book's id. Topics tell the librarian which tasks the manuscript covers; the skill uses the project's own skill names, up to 8, plus "project conventions". Both lists split on commas, so a comma inside one criterion breaks it in two:

```bash
trove ms create "How we ship" --item-id <itemId> --auto-update --description "How this project ships: rules, pitfalls and decisions from its skills and agent docs." --topics "<skill names matching ^[A-Za-z0-9._-]+$, max 8>,project conventions" --criteria "Every rule names the skill or file it came from,Pitfalls say what broke and the fix,Rules that no longer match the repo are removed" --json --no-session
```

On the Personal plan, `ms create` can refuse the auto-update part. The book is still created, and keeping it up to date on its own needs the Professional plan.

These are the read commands the hook names. `<id>` is a manuscript's id; the text itself goes to the `trove:book-writer` agent:

```bash
trove ms list --json
trove ms show <id>
```

In order, with an agent doing the typing:

1. **Install, sign in** and enable your agent.
2. **Create the shelf** and add its books.
3. **Seed the manifest** with `trove init --name "<project>"` in the repo.
4. **Create a manuscript** with the `trove ms create` block.
5. **Install the Stop hook**: save the Python file as `~/.claude/hooks/manuscript-nudge.py` and add the `Stop` entry to `~/.claude/settings.json`.
6. **Add the procedure** from the CLAUDE.md block to your global CLAUDE.md.

After some sessions, compare each manuscript's `createdAt` from `trove ms list --json` with its book's `updatedAt` in `trove items list --json --no-session`, matching them by `itemId`.

If a book has not moved since the day you created its manuscript, the end-of-task step is not running, whatever the config says. That is how I found 12 of 15.
