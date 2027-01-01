# /content revise

Run: `content-runs/$ARGUMENTS/`. Use this after Yotam has edited the draft item (in the admin panel or in git).

1. **Find his edits:** run `node web/scripts/content/pipeline.mjs revise-diff content-runs/<slug>/handed-over.md web/content/items/<mode>/<slug>.md`.
   It lists the paragraphs he rewrote, deleted or added.
2. **For each change, name the move it shows,** in one line. Examples: "he cut the hedge 'נראה ש'", "he split a
   long sentence at the semicolon", "he replaced 'פלאגין' with 'תוסף'". Base each one on the before/after pair.
   - Ignore pure fact or typo fixes.
   - A fact fix is a sign that the fact check missed something. Note it for the run report.
3. **Propose changes to the voice book** (the Trove book "Voice Store — yotam-fromm", `cmueh5b770twep80i9ivuhuh9`) as a list,
   each with the page it belongs to and the exact text:
   - a rule to add, sharpen or remove, on the page of this kind of writing. It goes to "Voice · Shared ground" only when
     another kind of writing shows it too;
   - a word, on "Voice · Words", in one of the line forms of that page;
   - one of his edits, on "Voice · Corrections", with a Before and an After line;
   - a passage, word for word from the published item, on "Voice · Passages: posts and books".
   When a proposal contradicts a rule that is there, show both and ask.
4. **Apply only what Yotam approves.**
   - Give the approved text to the `trove:book-writer` agent, with the book, the page title and the section.
   - Then run `node web/scripts/content/pipeline.mjs voice-pull` and `voice-check <mode>`, read `git diff voice/`
     (this repo is public: nothing private may enter a copy), and commit the copies.

The voice book is reviewed, not accreted. A new rule replaces an old one where they overlap, and there is no changelog.
