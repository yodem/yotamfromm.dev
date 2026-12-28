# /content cite-check

Run: `content-runs/$ARGUMENTS/`.
P = `node web/scripts/content/pipeline.mjs`

Which checks run depends on the mode (`checksFor` in `web/scripts/content/cite-pass.ts`):
- **philosopher:** citations.
- **developer:** facts instead of citations.
- **together:** both.

## Citations (philosopher, together)
1. Re-run `P verify-quotes content-runs/<slug>/evidence.json content-runs/<slug>/quote-results.json`.
2. Run `P cite-pass content-runs/<slug>/draft.md content-runs/<slug>/quote-results.json 0`.
   - It lists the paragraphs (0-based) that contain a quote with no verified evidence entry. This includes a quote
     that is in the draft but not in `evidence.json`.
   - Exit 0 means there is nothing to fix.
3. **Rewrite each listed paragraph once.**
   - Use the exact quote from a verified evidence entry, or drop the quote marks and paraphrase.
   - Do not change other paragraphs.
4. Run `P cite-pass content-runs/<slug>/draft.md content-runs/<slug>/quote-results.json 1 --write`.
   - Paragraphs that still fail get ` [NEEDS REVIEW]` appended in the file.
   - There is no third attempt. Code decides this, not you.

## Facts (developer, together)
1. Run `P fact-check content-runs/<slug>/draft.md content-runs/<slug>/repos.json`.
   - Every number, percentage or multiplier must appear in an approved fact (`web/content/cv-facts.json`, status
     `approved`) or in a repo excerpt.
   - Unverified numbers are listed with their sentence.
2. **Rewrite each such sentence once:** remove the number, or back it with a repo excerpt added to `repos.json`.
   Re-run the check.
3. **If it still fails,** append ` [NEEDS REVIEW]` to that paragraph yourself, and list it.
4. **Claims without numbers** (a tool "checks every citation", a team "uses X") must match the README or the
   approved facts. Check them by reading. A claim you cannot back gets the same one rewrite, then
   `[NEEDS REVIEW]`.

## Report
Write `content-runs/<slug>/cite-report.json` with the verdicts. Then tell Yotam in Hebrew, briefly, what was
verified, what was rewritten and what is marked.
