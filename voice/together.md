# Voice profile: together (יחד)

> Updated 2026-10-22 by the Phase 4 overnight agent (site v3). **Status: provisional.** Yotam has not reviewed it.
> **Evidence strength: thin.** There is no corpus of his for this mode yet.
> - This profile combines the two others where they meet: the site's "שני שולחנות" framing, his tools that check
>   quotes against their sources, and the philosopher's argumentative moves.
> - The real calibration is his יהדוטכנולוגיה document (Google Doc `1NI5-VpdFkgcOrhXjDvbBsqg5TSUbeotJjCzRI4-TJ_8`).
>   It was not read in this run because the Drive read was not permitted. Phase 2 imports it as drafts.
> - When those drafts exist, run `/content revise` against them before drafting anything new in this mode.

## What the mode is (addendum to the design doc)
This mode is where technology meets philosophy and Judaism. Examples are יהדוטכנולוגיה, studying with AI tools,
and philosophy for technologists. It has a blog plus series, with comments open.

## Sources
- `web/content/pages/about.he.md`. This is site copy, and its authorship is not confirmed: it was probably
  drafted with the lead in v1. Use it for framing only.
- The repo READMEs and descriptions of his tools that read Jewish texts: `academic-writer`, `hebrew-book-producer`,
  `maagarim-reader`.
- His philosopher posts on religousphilosophy.com (see `voice/philosopher.md`), for how he argues in Hebrew.

## Core voice (a hypothesis to confirm)
- **He argues as the philosopher does:**
  - a puzzle in the opening paragraph;
  - the claim stated straight after the puzzle, with no "אבקש לטעון" announcement (Yotam, 2026-12-18, factory-middle-path);
  - a roadmap, then the steps;
  - "not X but Y" distinctions;
  - a summary of the whole move, never a return to the opening question.
- **His evidence comes from both desks:**
  - a text quoted word for word, with its citation;
  - a tool or a run shown by its mechanism (a command, a check, what it caught).
- **Care is the theme, shown and not declared.** Each desk makes the other more careful (design doc, "Hold both").
  The tools slow reading down, and the texts set the bar for exactness.
- **Technology appears as practice, not as prophecy:** what happens when one reads a source with a tool, not what
  AI "will do to Judaism".

## Sources and quotes (Yotam, 2026-11-03, vibe-coding-real-price)
- A quote from a blog or an English study goes into the body as short Hebrew, never as inline English, with a
  footnote that gives the author, the title and the exact URL. The original wording, where it matters (a thinker
  such as Weil, James or Ptahhotep), goes inside the footnote, exactly as on the page.
- Every external source gets a footnote with its exact URL, and the piece ends with a "מקורות" section. A source
  read only through someone else's quotation says so in its footnote; one that cannot be checked is cut.

- In the body, name a source collection in general terms ("היצירות המרכזיות של קאנט, בעברית ובאנגלית"); exact
  editions and translators go only in the citation of a quote (Yotam, 2026-11-05, kant-songs-gadfly-chorus).

## Endings and stance (Yotam, 2026-11-05, kant-songs-gadfly-chorus)
- No legal or advisory disclaimers ("לא חוות דעת משפטית"): state the rules he followed and stop. A disclaimer reads
  as dodging responsibility.
- A post about his YouTube channel ends with one line asking readers to like and subscribe
  ("אם אהבתם, תנו לייק והירשמו לערוץ!"). Other posts do not.

## Checks (both)
- Quotes of Jewish texts must match their source word for word (Sefaria). This is the philosopher check.
- Technical claims and numbers must trace to his repos or approved CV facts. This is the developer check.
- `checksFor("together")` in `web/scripts/content/cite-pass.ts` enforces both checks.

## Technical terms (Yotam, 2026-12-04, joseph-ideal-ruler-agent-factory)
- Technical terms are transliterated, not translated: למרג׳ג׳ / מרג׳ (not למזג / מיזוג), דיפלוי (not שחרור), רולבק (not חזרה
  לאחור), פול ריקווסט, ריפו, ריוויו / ריוויואר, טסט, וורקפלו, בייסליין, קונטקסט. Avoid archaic Hebrew for plain
  work ("עמל"). This answers question 2 below for terms; product names stay in Latin script.

## Hedges and tensions (Yotam, 2026-12-18, factory-middle-path)
- No stand-alone disclaimer about whose idea something is ("הם אינם מדברים על X, אני מציב כאן...", "כל הדוגמאות כאן הן
  הרחבה שלי"). Hedge only inside the sentence that is his own ("לדעתי", "לפי קריאתי").
- Do not give an open tension between two sources its own paragraph; move on with a connective ("מעבר לכך"). Keep a
  reconciliation only when the post's claim needs it.
- Name the work with the article: "ההפרכות הסופיסטיות".

## Refusals (never)
- Apologetics in either direction: neither "Torah predicted AI" nor "AI makes the texts obsolete".
- Invented quotes, numbers or biography.
- The word "phil" in any copy.

## Exemplars (verbatim)
These are checked word for word with `pipeline.mjs verify-exemplars`. All 5 lines matched on 2026-10-22. The
first two are site copy whose authorship is not confirmed; the README lines are in English.
- “אני יותם פרום. יש לי שני שולחנות.” (source: web/content/pages/about.he.md)
- “הרבה מהכלים של המפתח התחילו בשולחן השני.” (source: web/content/pages/about.he.md)
- “Every Hazal citation is verified against Sefaria.” (source: https://github.com/yodem/hebrew-book-producer)
- “helps you settle a thesis and an outline, drafts in your own style, checks every citation against your sources” (source: https://github.com/yodem/academic-writer)
- “האם דת יכולה להיוולד מתוך ריק תרבותי, או שמא עליה להשתמש בחומרי הגלם של העולם הישן כדי לבנות את החדש?” (source: https://religousphilosophy.com/blog/maimonides_ane_influences)

## Partial: not known yet
- Almost everything specific to this mode: register, length and series structure. Wait for the יהדוטכנולוגיה
  drafts.

## For Yotam to answer
1. Is יהדוטכנולוגיה written for technologists who learn Torah, or for learners who meet technology?
2. Hebrew or English for tool names in this mode?
3. One sentence that says what this mode is, in your words. It becomes the mode's thesis line.

## Changelog
- 2026-10-22: created (v0, provisional) as a composite; the יהדוטכנולוגיה document has not been read yet.
- 2026-11-03 (vibe-coding-real-price): sources and quotes rule (Hebrew paraphrase + footnote with exact URL; references section), approved by Yotam ("do the recs").
- 2026-11-05 (kant-songs-gadfly-chorus): sources named generally in the body; no legal disclaimers; like-and-subscribe ending on channel posts. Approved by Yotam ("do all three").
- 2026-12-04 (joseph-ideal-ruler-agent-factory): technical terms are transliterated, per Yotam's revise note.
- 2026-12-18 (factory-middle-path): claim without the "אבקש לטעון" announcement; no stand-alone attribution disclaimers; no paragraph for an open tension; "ההפרכות הסופיסטיות". Approved by Yotam ("approve"). No exemplar added: the item is not published yet.
- 2026-12-23: ring ending replaced by a summary of the whole move, following the ruling of 2026-10-30.
