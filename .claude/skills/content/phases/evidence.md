# /content evidence

Run: `content-runs/$ARGUMENTS/`. Read `thesis.md` and `sources.md`.

1. **For each passage the argument needs,** add an entry to `content-runs/<slug>/evidence.json`:
   ```json
   { "id": "avot-5-19", "quote": "<the exact words>", "citation": "פרקי אבות, ה, יט",
     "source": { "kind": "sefaria", "ref": "Pirkei Avot 5:19" } }
   ```
   - `kind: sefaria`: give the English Sefaria ref. The checker fetches the Hebrew text itself.
   - `kind: trove | web | print`: also capture `"text"`, the source passage copied from the source (a Trove page
     read with `trove --no-session items get <id> --page N`, or the web page). For a printed book with no captured
     text, leave `text` out. It will come back `source-unavailable` and go to Yotam.
   - Copy quotes from the source; never type them from memory.
   - Use `[...]` for an elision.
   - Set `allowNiqqudDifference: true` only when Yotam quotes an unpointed text and the source is pointed.
2. **Verify:** run `node web/scripts/content/pipeline.mjs verify-quotes content-runs/<slug>/evidence.json content-runs/<slug>/quote-results.json`.
   It compares the words (letters and niqqud), not punctuation, te'amim or quote marks. ה׳ equals the
   Tetragrammaton. Exit 0 means every entry verified.
3. **For each entry that does not verify:**
   - `mismatch`: fix the quote from the source text. If the argument needs the wording as he remembers it, drop
     the quote and paraphrase without quote marks.
   - `niqqud-differs`: copy the source's niqqud.
   - `source-unavailable`: list it for Yotam. It is never treated as verified.
4. **Developer mode has no quote evidence.** Instead, put repo excerpts that back each technical claim in
   `content-runs/<slug>/repos.json` as `[{ "ref": "yodem/<repo>/<path>", "text": "<excerpt>" }]`.
   **Together mode** does both.
