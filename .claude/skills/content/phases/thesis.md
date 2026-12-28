# /content thesis

Run: `content-runs/$ARGUMENTS/`.

The thesis is **Yotam's claim**. Whether he types it or dictates it, you may edit it into one tight, correct
paragraph built only from his own claims (step 3): an English paragraph in a developer post, Hebrew in every other
mode. It counts only once he approves it (Yotam, 2026-10-28). If he
asks to keep his exact words, keep them verbatim.

1. **Ask him for it.** Show the idea and the sources list, then ask: "מה הטענה שלך, במשפט אחד או שניים?"
   - You may offer up to three questions that sharpen it.
   - You may not offer candidate theses.
2. **Write his reply exactly** into `content-runs/<slug>/thesis.md`:
   ```
   # Thesis (Yotam, verbatim, <date>)
   <!-- thesis:start -->
   <his text exactly as given>
   <!-- thesis:end -->
   ```
3. **Edit it into one paragraph,** typed or dictated, unless he asked for his exact words (Yotam, 2026-10-28):
   - Keep his raw text (typed or dictated) in `thesis.md` below the markers, as the record.
   - Between the markers, put one tight, correct paragraph (in the language of the post) built **only from his own claims** in this run
     (his dictation, his answers to the sharpening questions, `idea.md`). Add no claim, example or position.
   - Rewrite, do not transcribe: his ideas in simple, serious written language, not his spoken phrasing
     (no "בכל מקרה", no fillers or slang lifted from the dictation). Same claims, new sentences (Yotam, 2026-11-10).
   - Head it `# Thesis (Yotam's ideas, condensed by Claude at his request, <date>; pending his approval)`.
   - Show it and ask for one word. On his approval, change the heading to `approved by Yotam ("<his word>"), <date>`.
     His approval makes it his thesis; until then `/content draft` stops.
   - Do not send him round after round of "retype it" or "approve each fix": one edited paragraph, one approval.
4. **If he says "you write it" with no ideas of his to work from,** stop. Answer that the pipeline needs his claim,
   and ask the sharpening questions instead. The model never invents the thesis.

`/content draft` and `/content publish-check` run `pipeline.mjs thesis-check`. The draft must contain this text
unchanged, so place it as the thesis sentence of the opening paragraph.
