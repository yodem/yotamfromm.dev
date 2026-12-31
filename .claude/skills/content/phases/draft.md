# /content draft

Run: `content-runs/$ARGUMENTS/`.

## Gates (stop at the first failure)
1. **Provider:** `node web/scripts/content/pipeline.mjs provider` must print `claude`.
   - Gemini is built as an adapter and stays **off** until Yotam has a budget
     (`CONTENT_DRAFT_PROVIDER=gemini` + `CONTENT_GEMINI_ENABLED=1` + `GEMINI_API_KEY`).
   - If it errors, stop and report.
2. **Voice:** `pipeline.mjs voice-check <mode>` exits 0.
3. **Outline:** every claim in `outline.md` is approved (`- [x]`).
4. **Thesis:** `thesis.md` exists with his text between the markers.

## Read the standard first
- **Developer pages:** load the page "Web · Developer writing: posts, project pages and How I work" of the Trove book
  "Yotam's Website Rules" before writing: find its number with `trove --no-session items toc cmvne838b05wr0jujsbpxgmzy`,
  then read it with `trove --no-session items read cmvne838b05wr0jujsbpxgmzy --pages <N>`. If the title is not in the
  list, stop and say so. Read `voice/developer.md` too; which of the two wins is the first hard rule of `SKILL.md`.
  Look for: English and LTR, a story not a template, what is behind a change, the steps, a balanced verdict, the agent
  test, and commands (a post explains in prose with at most one real prompt; "How I work" pages and project pages
  carry the commands to copy).
  If Trove is unreachable, stop and say so.
- **Philosopher and together pages:** `voice/<mode>.md` is the binding profile. Also read the Trove book "כתיבה אקדמית
  בעברית — Hebrew Academic Writing Conventions" (`cmvoeigbq0ygw0jujv3eorvxy`): `trove --no-session items toc <id>`, then the
  pages you need with `trove --no-session items read <id> --pages <N>`, for Hebrew usage, collocations and agreement.
- **Passages and corrections:** before the first sentence read "Voice · Passages: posts and books" and "Voice · Corrections" of
  the voice book: find their numbers with `trove --no-session items toc cmueh5b770twep80i9ivuhuh9`. For an `article` or a `study`
  in the philosopher mode read "Voice · Academic prose" too; it wins over the page on posts. If Trove is unreachable, say so
  and draft from the voice file alone (Yotam, 2026-10-28).

## Draft
- **Write `content-runs/<slug>/draft.md`:** Hebrew for philosopher and together (`lang: he`, right to left),
  English for developer (`lang: en`, left to right), in `voice/<mode>.md`'s moves, terminology and
  structure. Use only approved claims.
- **Place his thesis verbatim** as the thesis sentence of the opening paragraph; in a developer post that is the
  English paragraph, unchanged.
- **Quote only from `evidence.json`,** with exactly the entry's `quote` text inside ״…״ and its `citation` in
  parentheses after it. A quote with no evidence entry will fail the citation check, and so will a quote whose
  citation is not its entry's (a bare `(שם)` takes the previous quote's citation) or one that joins words across
  an entry's `[...]`. Publish-check rechecks every quote in the final body.
- **Developer counts bind to their noun:** "40 מהנדסים" passes only if a source says 40 of the same thing (the
  lexicon is in `web/scripts/content/fact-check.ts`); a percentage matches only a percentage, a multiplier only a multiplier.
- **Developer: no number** that is not in an approved cv-fact or in `repos.json`.
- **A number in parentheses is a citation locator only in a reference shape:** a source, then its locators
  (`(בן מימון, מורה נבוכים, עמ' 184)`, `(אתיקה ניקומאכית, ב, 1)`, `(שם, 184)`, `(בראשית 12:3)`). Anything else,
  `(מהנדסים, 40)` or a bare `(בראשית, 12)`, is checked as a claim.
- **Write nothing about Yotam** that is not in his own material.
- **The drafting prompt** carries only:
  - his published writing and the voice file;
  - the run folder;
  - public sources.
  It never carries comments, subscribers or private data.

## Hand over as a draft item
1. Run `/content cite-check <slug>` first. A draft with unresolved failures can still be handed over, but its
   `[NEEDS REVIEW]` marks stay in place.
2. Copy the checked body to `content-runs/<slug>/body.md` and run
   `node web/scripts/content/pipeline.mjs write-draft content-runs/<slug>/meta.json content-runs/<slug>/body.md`.
   It writes `web/content/items/<mode>/<slug>.md` with **status: draft** and a pipeline source note. There is no
   option to publish.
3. Also keep the handed-over body as `content-runs/<slug>/handed-over.md`, so that `/content revise` can compare
   it with his edits.
4. The live admin lists only deployed files: commit the item and ask Yotam before pushing, or it is not there for
   him to review ("I can't see it on admin panel as draft", 2026-11-13).

Publishing happens only when Yotam clicks publish in the admin panel.
