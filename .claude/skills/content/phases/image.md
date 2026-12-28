# /content image

Run: `content-runs/$ARGUMENTS/`.

The image pipeline is Phase 4's image step:
- **Style guide:** `content/image-style.md`.
- **Code:** `web/src/lib/images/**` and `web/scripts/images/**`.
- **Providers** (`IMAGE_PROVIDER`; no preference is recorded): `codex` (the default when unset); `gemini`, the API
  adapter, which needs `IMAGE_GEMINI_ENABLED=1` and a `GEMINI_API_KEY` that Yotam sets; `placeholder`,
  deterministic, also the fallback when Codex is not usable.

1. **Check that the image pipeline is installed:** `ls web/scripts/images/`. If it is missing, say "the image
   pipeline is not installed on this branch yet", skip this step and leave the item without an image. Do not
   improvise one.
2. **Give the image prompt builder only this item's content:**
   - the title;
   - the central idea (the thesis);
   - one concrete image taken from the text (an object, a place, a scene named in the body).
   The style guide supplies the palette variant for the mode and what never appears: no faces, no likeness of
   Yotam, no text in the image.
3. **Generate** with the configured provider. Output:
   - a WebP staged under `web/scripts/images/proposed/<slug>/`, within the size cap;
   - the prompt stored with it (staged too; it is never copied to `public/`).
   Nothing goes under `web/public/` here: `public/` is served and exported as is, so a proposed cover or prompt
   there would leak the draft. The cover reaches `web/public/media/<slug>/cover.webp` only after the item is
   published, via `node web/scripts/images/regenerate.mjs promote <mode> <slug>` (it refuses a draft).
4. **Record the image** in `content-runs/<slug>/meta.json` as `"image": { "src", "alt" (describing the image;
   English for a developer post, the language of the post in every other mode), "prompt", "provider" }`, so
   `write-draft` carries it.
   - For an item that already exists, write the proposal to `web/content/images.proposed.json` (slug → image)
     instead of editing the item file.
5. **Yotam approves each image.** Regenerating is the same command again.
