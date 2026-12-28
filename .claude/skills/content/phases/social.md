# /content social

Run: `content-runs/$ARGUMENTS/`. Yotam asked for this on 2026-11-05: every post that has a social audience gets its
short social version, an image, and a scheduled upload, without him asking each time. It runs after
`/content publish-check` passes. It is not for drafting the piece (`/content draft`) or for learning from his edits
(`/content revise`).

## 1. Choose the channels (deterministic; write them to `meta.json` as `"channels"`)
| item | channels |
|---|---|
| philosopher, type `post` | facebook |
| together, type `post` | facebook, linkedin |
| developer, type `post` | linkedin |
| any `article`, `study` or `project` | none, unless Yotam names a channel |

`/content ideate` writes this proposal into `meta.json` at step 4; `--channels` overrides it. No channel: stop.

## 2. Write the text, one file per channel
- **Facebook → `facebook.md`:** follow `/content facebook` steps 0-3 exactly (Hebrew, 2-3 paragraphs, a hook in the
  first sentence, quotes only from `quote-results.json`). Its cite-pass must list nothing.
- **LinkedIn → `linkedin.md`:** always Hebrew, for developer items too (Yotam, 2026-12-04: "Always wrote linkdin posts in Hebrew"); technical terms transliterated, company and product names as written. 3-5 short
  paragraphs, about 120-200 words, first person, `voice/<mode>.md` shortened.
  - The first two lines carry the reader's problem (LinkedIn cuts the post after them), as the developer voice
    opens: the general question, not an anecdote.
  - Then the method in two or three sentences and one concrete detail from the piece (a number, a prompt, a result
    that the fact check already passed).
  - End on the post's sharpest point, then one short line in his voice that leads into the item's URL, which goes in
    the post itself on its own line, built from `web/src/lib/routes.ts` (Yotam, 2026-11-27). Never a flat "see more
    on my site", and never "in the first comment".
  - Nothing new: every fact is already in the item. No hashtags beyond three at the very end, no emoji.
  - Check: `node web/scripts/content/pipeline.mjs fact-check content-runs/<slug>/linkedin.md content-runs/<slug>/repos.json`
    exits 0.
- Facebook: never put the URL in the post body (it goes in the first comment). LinkedIn: the URL is in the body.
  Never a Claude byline.

## 3. Make the image in Gemini (Facebook only; skip this step when Facebook is not a channel)
- In Chrome (`claude-in-chrome`), open https://gemini.google.com/app in a new tab of the session's group.
- Prompt: `Create an image:` + the item's own concrete image (reuse the "Show this one concrete image" line of its
  brief in `web/scripts/images/briefs.json`) + the site style in short: hand-made printmaking look, risograph or
  linocut texture, paper grain, two or three flat ink layers, the mode's colours; no people, faces or hands; no text,
  letters or numbers; matte. Square 1:1, for Facebook only: LinkedIn posts carry no image (Yotam, 2026-11-27).
- Look at the result yourself. Regenerate once if it has text, a person or the wrong subject.
- Download it with the image's "Download full size image" button, copy it from `~/Downloads` to
  `content-runs/<slug>/social.jpeg`, and Read it to check it before upload.

## 4. Schedule each post in Chrome, 09:00 Asia/Jerusalem the next day (or `--at`)
- **Gate first:** the item's link (in the LinkedIn body, in Facebook's first comment) must work when the post goes live. If the item is still
  `status: draft`, do not schedule: report that the post is ready and wait for Yotam to publish the item (or to
  say "schedule anyway").
- **Account check:** read the signed-in name in the composer. It must be Yotam Fromm (or his page). Not signed in:
  stop and ask him to sign in; never type a password.
- **Facebook:** the composer on his profile (or his page through Meta Business Suite, if that is where he posts).
  Paste `facebook.md`, attach `social.jpeg` with `file_upload` on the composer's file input, open the schedule
  option and set the date and 09:00. If the composer offers no schedule option (a personal profile without
  professional mode), stop before posting and report; never post immediately instead.
- **LinkedIn:** https://www.linkedin.com/feed/ → "Start a post", paste `linkedin.md` (no image), the clock icon
  → date and 09:00 → Schedule.
- **Attaching the image (learned 2026-11-27, replaces the clipboard route):** patch `HTMLInputElement.prototype.click`
  so a file input is kept (appended to the page if detached) instead of opening the system picker, click the
  composer's photo button, `find` the file input, and use `file_upload` with the image path. Older note
  (2026-11-05): neither composer exposes a file input, a synthetic paste is ignored,
  and both sites block fetching from localhost. What works: put the image on the macOS clipboard
  (`osascript -e 'set the clipboard to (read (POSIX file "<path>.jpg") as JPEG picture)'`), read it in the page with
  `navigator.clipboard.read()` into `window.__img`, then patch `HTMLInputElement.prototype.click` so a file input
  gets `window.__img` and a `change` event instead of opening the system picker, and click the composer's
  Media / "הוספת תמונות או סרטונים" button. Do it per tab, with the tab in front.
- Facebook's composer (`/post/create`) has "תזמון": set the time there and stop before "תזמון למועד מאוחר יותר".
  LinkedIn: the clock → date and time → Confirm returns to the composer; stop before its Schedule button.
- **A blank line before every paragraph, always (Yotam, 2026-11-27).** Both composers drop the blank lines when
  text is pasted. After pasting, list the editor's `<p>` children with JS. Wherever two paragraphs touch, put the
  caret at the end of the first (a DOM range on that `<p>`) and press a real Return. Remove doubled blanks with
  Backspace. Check the list against the file before going on.
- Click the final Schedule only after a screenshot shows the right text, with its blank lines, the image (Facebook only), and the
  right date and time.
- Then open the scheduled-posts list and confirm the post is there. Save a screenshot path in the run report.
- A scheduled Facebook post cannot carry a first comment. Give Yotam the item URL to paste as the first comment after
  09:00 (`https://yotamfromm.dev/<mode route>/<slug>/`).

## 5. Report
Channels, each text file, the image path, the scheduled time per channel (from the confirmation screen), and
anything that stopped a step. After he approves a Facebook text, `/content facebook` step 5 adds it to his Drive doc.

Never: post immediately, schedule a post that links to a draft (unless he says so), enter credentials, accept
terms or change account settings, or use the word "phil".
