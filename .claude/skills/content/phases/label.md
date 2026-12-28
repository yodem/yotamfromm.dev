# /content label

Run: `content-runs/$ARGUMENTS/`. Read `draft.md` and `meta.json`.

1. **Propose labels** (the design's label kinds):
   - **mode:** `developer` | `together` | `philosopher`. Cross-over pieces go to `together`.
   - **type:** `post` | `article` | `study` | `project`.
   - **category:** exactly one, from the controlled list.
     - Use the categories already in `web/content/labels.proposed.json` and in existing items
       (`grep -h '^category:' web/content/items/*/*.md | sort -u`).
     - Propose a new category only with a reason. Yotam decides.
   - **series:** `{ slug, order }` when the piece is part n of m (for example יהדוטכנולוגיה or a course).
   - **tags:** 2 to 6, chosen only from the mode's list in `web/content/tags.json` (read the array for the proposed
     mode: `developer`, `together` or `philosopher`). The registry is per mode: a tag listed for one mode is not valid
     for another. Never invent a tag: `write-draft` rejects an unregistered one and the site build fails on it. If no
     registered tag fits, say so in the proposal as "needs a new tag: <tag>, reason" and leave it out of `meta.json`;
     Yotam adds it to `tags.json` first.
2. **Write the proposal** into `content-runs/<slug>/labels.proposed.json` with a one-line reason per label (every proposed tag must appear in the mode's `tags.json` list).
3. **Show it to Yotam.** Copy into `meta.json` only what he accepts or edits.

This step only proposes labels; Yotam accepts or edits each one in the admin panel or here.
