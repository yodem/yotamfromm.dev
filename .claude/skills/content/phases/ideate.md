# /content ideate

This is step 1 of the content pipeline:
ideate → sources → thesis → evidence → outline → draft → cite-check → image → label → publish-check → (his edits) → revise.
The run folder contract is in `.claude/skills/content/SKILL.md`. Read it once.

Idea: $ARGUMENTS

If the arguments start with `--propose`, skip to **Proposing topics** below; otherwise follow steps 1-6.

1. **Keep his words.** Write the idea exactly as Yotam gave it into `content-runs/<slug>/idea.md` under
   `## His words`. Do not tidy it.
2. **Propose a mode, with a one-line reason.**
   - `developer`: AI-enablement work, tools, practice.
   - `philosopher`: Jewish thought, philosophy, texts.
   - `together` (יחד): where they meet, e.g. יהדוטכנולוגיה, studying with AI tools.
3. **Propose a type** (`post` | `article` | `study` | `project`) and a short latin slug (`a-z0-9-`). Create the
   folder with `node web/scripts/content/pipeline.mjs run-dir <slug>`.
4. **Write `content-runs/<slug>/meta.json`** with `{ "mode", "type", "slug", "title" (a working title in the language of the post),
   "category": "", "tags": [], "publishedAt": "<today>", "run": "content-runs/<slug>", "channels": [] }`.
   `channels` follows the table in `social.md` step 1: a philosopher post → `["facebook"]`, a together post →
   `["facebook", "linkedin"]`, a developer post → `["linkedin"]`, an article, study or project → `[]`. Say it in
   the proposal; once publish-check passes, `/content social <slug>` runs for any non-empty list.
5. **Check the voice profile:** run `node web/scripts/content/pipeline.mjs voice-check <mode>`. If it exits 1, say
   so: drafting in that mode will be refused until `pipeline.mjs voice-pull` has copied the voice book.
6. **Ask Yotam to confirm the mode and the type.** Stop there. A long philosopher article may instead go to
   academic-writer (`/academic-writer:write`); its output is imported later as a draft.

## Proposing topics (`--propose [mode]`, E1)

Fill the topic backlog `web/content/topics.yaml` with proposals. Yotam accepts or rejects them in admin
(`/admin/topics/`, "נושאים"); you never do.

1. **Read the backlog first** (`web/content/topics.yaml`) so you do not propose a topic that is already there, in
   any status (a rejected topic stays rejected unless Yotam reopens it).
2. **Find candidates only in real evidence**, for the given mode or for all three:
   - his Trove journals (`trove` CLI with `--no-session`; Personal books only, never Sefaria material);
   - his recent repos (commits, READMEs);
   - analytics (E4) once it exists: the admin "אנליטיקה" screen's top items and site search queries;
   - gaps in the site itself: `web/content/labels.json` categories or series with no item or one item.
   Each proposal needs at least one source you actually opened. No source, no proposal.
3. **Append each proposal** under `topics:` with exactly these keys:
   `id` (latin `a-z0-9-`, unique in the file), `topic` (Hebrew), `mode`, `angle` (what the gap or the evidence is,
   in a sentence or two, not a thesis you made up), `priority` (one past the mode's current last), `status: proposed`,
   `sources` (the refs you opened: item paths, `labels.json#categories.<key>`, Trove page refs, URLs),
   `createdAt: '<today, YYYY-MM-DD>'` (quoted). Never write another status, and never change an existing topic's
   status or priority.
4. **Validate:** `cd web && npx vitest run tests/unit/topics-schema.test.ts`. If it fails, fix your entries, not the test.
5. **Report** the proposals in one short list (topic, mode, sources) and stop.

Never: invent the idea or its stakes, use the word "phil" in copy, or touch `web/content/items/`.
