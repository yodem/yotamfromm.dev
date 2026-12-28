# /content revise

Run: `content-runs/$ARGUMENTS/`. Use this after Yotam has edited the draft item (in the admin panel or in git).

1. **Find his edits:** run `node web/scripts/content/pipeline.mjs revise-diff content-runs/<slug>/handed-over.md web/content/items/<mode>/<slug>.md`.
   It lists the paragraphs he rewrote, deleted or added.
2. **For each change, name the move it shows,** in one line. Examples: "he cut the hedge 'נראה ש'", "he split a
   long sentence at the semicolon", "he replaced 'פלאגין' with 'תוסף'". Base each one on the before/after pair.
   - Ignore pure fact or typo fixes.
   - A fact fix is a sign that the fact check missed something. Note it for the run report.
3. **Propose changes to `voice/<mode>.md`** as a list:
   - a rule to add, sharpen or remove;
   - a terminology swap;
   - a new exemplar.
   A new exemplar must be his sentence, word for word, from the published item, with `(source: …)`.
4. **Apply only what Yotam approves.**
   - Add a changelog line with the date and the slug.
   - Re-run `pipeline.mjs voice-check <mode>`.

The voice file is reviewed, not accreted. A new rule replaces an old one where they overlap.
