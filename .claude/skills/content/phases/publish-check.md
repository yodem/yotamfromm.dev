# /content publish-check

Run `node web/scripts/content/pipeline.mjs publish-check $ARGUMENTS`.

It reads `web/content/items/<mode>/<slug>.md` and the run folder, and opens the draft's page in a browser. It reports blockers and exits 1 if there are any:
- status is not `draft`;
- the source note is missing;
- `[NEEDS REVIEW]` paragraphs remain;
- the thesis is not verbatim;
- quotes are unverified (philosopher, together);
- numbers are unverified (developer, together);
- the layout check failed or did not run: it builds the site with drafts (`web/playwright.layout.config.ts`, a minute
  or two) and opens this draft's page at 375px and 1280px. Anything past the screen edge (a long code line, a table, an
  embed) or a serious axe violation blocks. `--no-layout` skips the build, and the item stays blocked.

Report the result to Yotam in Hebrew.
- **Ready** means "ready for your review in the admin panel", nothing more.
- This command never changes the item and never sets `status: published`.
- Publishing happens only when Yotam clicks publish.
- The site's safety gate runs again on the built output when he publishes.
