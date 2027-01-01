---
mode: developer
type: project
title: "jewish-philosophy"
summary: "The platform behind religousphilosophy.com, a Hebrew site for teaching Jewish philosophy: a Next.js client, a Strapi content system, YouTube importers, a Gemini categoriser for answered questions and a content backup. How a page gets its data, what is checked and working, what is not proven, and how to run it."
category: websites
tags: [nextjs, strapi, rtl, hebrew]
lang: en
status: published
outcome: active
publishedAt: "2026-10-22"
createdAt: "2025-07-04"
updatedAt: "2026-11-04"
comments: false
source: { kind: manual, ref: "GH yodem/jewish-philosophy at 1b9d756 (README, CLAUDE.md, client/src/utils/fetchApi.ts, client/src/data/loaders.ts, client/src/app/api/revalidate/route.ts, server comment lifecycle and controllers, server/scripts READMEs, backup/README.md); live site religousphilosophy.com", note: "Current state, checked 2026-11-04: fetch-error mapping check 7 assertions pass (on an inlined copy), backup alert test 12 ok, backup redirect test 33 requests none carried Authorization, home page and /playlists HTTP 200. Build, Playwright e2e and the chat not re-run." }
image: {"src": "/media/jewish-philosophy/cover.webp", "alt": "A wooden lectern holding an open book, with a small video player beside it showing only a play triangle, and a little box of glossary cards", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): jewish-philosophy\nCentral idea: A Hebrew-first, right-to-left platform for Jewish philosophy education, with articles, video, questions and answers, and a glossary.\nShow this one concrete image from the text: a wooden reading lectern holding an open book, with a small video player showing only a play triangle beside it and a little card box of glossary cards\nWhy this image (the sentence or idea it illustrates): a Hebrew teaching platform of articles, video, questions and answers and a glossary of terms\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

[religousphilosophy.com](https://religousphilosophy.com) is a Hebrew site for teaching Jewish philosophy, and this repository, [yodem/jewish-philosophy](https://github.com/yodem/jewish-philosophy), is its platform. Every word of content on it is written by Prof. Shalom Tzadik. I built the platform so that his lectures, answers and books have one Hebrew home, and I keep it running. The site answers today: both the home page and `/playlists` return HTTP `200`.

The entry point is a push to `main`: the Next.js client deploys on Vercel. There is no CI. The content lives in Strapi, a content system, and the client reads it.

This page describes the platform as it is now. It is kept up to date rather than told as a history.

## How it is built

The repository has two halves with separate dependency trees and no root `package.json`:

- `server` is Strapi `5.46.1` with SQLite in development, the Resend email provider and a set of custom controllers.
- `client` is a Next.js `16` site (App Router, React `19`) in Hebrew, right to left. It reads Strapi through one fetch layer, `client/src/utils/fetchApi.ts`.

It holds articles (blogs), videos and playlists, responsa (a visitor's question and his answer), writings, glossary terms, authors and categories. Each main type has a `views` counter with a `POST /:id/view` route.

## How a page gets its data

**Only the server talks to Strapi.** The first line of `fetchApi.ts` is `import "server-only";`, from the small `server-only` package, so a client component that imports a loader fails the build. Client components call Next.js route handlers under `client/src/app/api` (twelve data routes plus `revalidate`), which fetch on the server. The token is read from `STRAPI_API_TOKEN`; the code still falls back to a `NEXT_PUBLIC_` name for older setups, which would put the key in the browser bundle, so do not set it.

**A failed fetch is never an empty list.** When Strapi is unreachable, `fetchAPI` returns an error object with status `503` and `data: null`; a `403` comes back as an error too. The by-slug loaders call `notFound()` only on a genuine empty `200`. This is how the site avoids telling a visitor that a playlist does not exist when the content system merely could not be reached, and avoids a cache keeping that false answer.

**The cache is per content type.** `client/src/data/loaders.ts` sets the revalidation time for each loader: the home page 14 days, the banner 24 hours, writings 30 days, responsa 60 seconds by default, and playlists one hour with a `playlists` tag. Detail loaders for playlists and videos use `revalidate: 0`, so a stale `404` is not served. A Strapi webhook calls `POST /api/revalidate` with the model name and the shared `REVALIDATE_SECRET`, and the handler refreshes the matching paths and tags (playlist and video changes also refresh the home page and `/playlists`). The banner time is long on purpose; the code comment says: "Short TTL here forces root-layout ISR rewrites across the whole site."

**Submitting a question or comment is guarded on the server.** The form uses `isPending` from `useActionState`. The server is the real guard: the responsa and comment controllers return an existing record when an identical one was created in the last 10 seconds, and skip the second email. From the responsa controller's create method:

```ts
    // Guard against double-submission: if an identical responsa was created in the
    // last 10 seconds, return it instead of inserting a duplicate.
    const incoming = ctx.request?.body?.data;
    if (incoming?.questioneer && incoming?.title && incoming?.content) {
      const tenSecondsAgo = new Date(Date.now() - 10000);
```

If duplicates still appear, the stronger fix is an idempotency key: a one-time id the form sends with each submission.

## Filing answers into categories

When the professor answers a visitor's question that has no categories yet, a Strapi lifecycle hook, `server/src/api/comment/content-types/comment/lifecycles.ts`, sends the question's title, content and his answer to Gemini in the background, with one retry. The model comes from `GEMINI_MODEL` and defaults to `gemini-3-flash-preview`. The hook writes categories through Strapi's Document Service API and re-reads the view count just before the update, so the count survives.

Its trigger is his Hebrew name in the comment's `answerer` field (`ANSWERER_TRIGGER`), so the hook fits only a copy of this repo; elsewhere, take the prompt pattern. In English the prompt says: choose only categories with a direct, proven link; expand abbreviations such as Rambam; map books to their authors; return an empty list if nothing fits, in JSON only. Its core, from `utils/prompt.ts`:

```prompt
אתה עוזר לזיהוי קטגוריות בתחום הפילוסופיה היהודית עבור אתר אקדמי. אני רוצה שתנתח כותרת ותיאור של תוכן ותזהה את הקטגוריות הרלוונטיות ביותר בצורה מדויקת ומדעית.

כותרת: ${input.title}
תיאור: ${input.description}${clarificationLine}

רשימת הקטגוריות הזמינות:
${categoriesList}

חשוב מאוד: זהו אתר אקדמי ונדרשת דיוק מקסימלי. בחר רק קטגוריות שיש להן קשר ישיר ומוכח לתוכן הנתון.

אם התוכן אינו מתאים לאף קטגוריה מהרשימה, החזר רשימה ריקה.

החזר תשובה בפורמט JSON בלבד:
{
  "categories": ["קטגוריה מהרשימה 1", "קטגוריה מהרשימה 2"]
}
```

The code fills the placeholders with the question, his answer and the site's closed list of category names. This excerpt leaves out the numbered selection rules and two worked examples. The repo also holds `analyze-*.ts` scripts for blogs, videos, writings, terms and responsa; they call a local analysis service that is not in the repo, so they do not run as they are.

## Importing from YouTube

Three scripts under `server/scripts` bring YouTube content in:

- `youtube-populate.ts` creates missing playlists and videos and skips existing ones.
- `youtube-single.ts` imports one playlist or video, or adds a video to a playlist already in Strapi.
- `youtube-sync.ts` runs the populate script, then posts to `/api/revalidate` with the `playlist` model so the home page shows the latest dates. Without `REVALIDATE_SECRET`, new videos still land in Strapi, but the homepage can stay cached for up to an hour.

The sync reads `YOUTUBE_API_KEY` and a write-capable `STRAPI_API_TOKEN` from `server/.env`, so it runs on a local or dev machine, not on Strapi Cloud. The script's README gives a daily cron line for it.

## The backup

`backup/backup-strapi.sh` pulls every collection type (published and draft) and the single types from the REST API into JSON files, and mirrors the media library. It needs only `bash` and `python3`. Any HTTP error on any page of any type, or any failed media download, fails the run; a failed type is never written as an empty file. Requests time out after 60 s and are tried up to three times. The Authorization header is never forwarded to a different host on redirect. The last output line is `BACKUP OK <dir>` or `BACKUP FAILED <n> errors`.

`backup/check-backup-fresh.py` alerts, by Telegram or email, when the latest run failed or the newest good run is older than `BACKUP_MAX_AGE_HOURS`, which is 26 hours by default. The output contains emails and other personal data, so the folder is created private.

## What is checked and working

I ran these today from a fresh clone. Nothing needed a secret or a network call.

**The fetch-error mapping check passes.** It has 7 assertions: a `403` is an error and not an empty array, a network failure is a `503` with `data: null` and not `[]`, and an empty `200` keeps `data: []` with no error. It printed "All fetchAPI error-mapping checks passed":

```bash
node --experimental-vm-modules scripts/test-fetchApi-errors.mjs
```

Run it from `client/`. It has a weakness: the script cannot import the server-only `fetchApi.ts`, so it tests an inlined copy of the mapping. A green run says the copy is right, not that `fetchApi.ts` still matches it.

**The backup alert check passes.** It printed 12 `ok` lines and `ALL OK`, including that an unreachable Telegram gives exit code `1` with no traceback:

```bash
python3 -I backup/tests/test_check_fresh.py
```

**The backup's redirect test passes.** It printed "OK: 33 redirected requests reached the other host, none carried Authorization", from `backup/tests/test_redirect_auth.py`.

**The live site answers.** `curl` of the home page and `/playlists` returned `200`.

## What is not working, or not proven

- **No test suite runs in CI, and I did not run the build.** `pnpm build` and the Playwright specs in `client/e2e` were not re-run: they need a full install and a local Strapi. The Playwright config says: "Never run tests against production Strapi to avoid polluting real data."
- **The error-mapping check tests a copy,** as above.
- **The categoriser is unmeasured.** It removed a chore, but it may file some answers wrongly and I would not know.
- **Deduplication and the cache times are unmeasured.** I have not checked whether duplicate submissions still occur or how many ISR writes the site uses.
- **The chat is not in this repo.** A chat that answers in the professor's words, from what he has published, exists only as draft pull request `#28` (`feat/sadik-side-chat`). I make no claim about how well it works, and a merge to `main` deploys production, so it stays on its branch.
- **The README is stale.** It names Next.js `15.4.4` and Strapi `5.17.0` and lists a `pnpm type-check` script the client no longer has; `package.json` has Next.js `16` and Strapi `5.46.1`.

## Do I use it

Yes. The site is live and I still ship to it, and I use the importers for new lectures. What I trust least is the categoriser, which I have never measured.

## Install and run it

Clone the repository (`<repository-url>` is https://github.com/yodem/jewish-philosophy), then install each half:

```bash
git clone <repository-url>
cd jewish-philosophy
```

The README asks for Node.js `18.0.0 - 22.x.x` and pnpm only, never npm or yarn. Copy `server/.env.example` to `server/.env`, and add Strapi's own secrets listed in `CLAUDE.md`, each a new random string of your own. Set `DATABASE_CLIENT` to `sqlite` and `DATABASE_FILENAME` to `.tmp/data.db`.

The client has no example file, so write `client/.env` from the list in `CLAUDE.md`: `NEXT_PUBLIC_STRAPI_BASE_URL` (your Strapi URL, port `1337` locally), `NEXT_PUBLIC_SITE_URL`, and a `REVALIDATE_SECRET` that the Strapi webhook sends as its `secret` parameter. Put the token in `STRAPI_API_TOKEN`.

Start Strapi first, in its own terminal:

```bash
cd server
pnpm install
pnpm develop
```

On first start, open the Strapi admin panel, create the first admin user, then create an API token under Settings, API Tokens, and paste it into `STRAPI_API_TOKEN` in `client/.env`. The importer creates entries, so give it a full-access token; a read-only one fails there.

Then start the site in a second terminal:

```bash
cd client
pnpm install
pnpm dev
```

To import from YouTube, work in `server/`. Set `STRAPI_BASE_URL` to your own Strapi's address, because unset it points at my production Strapi. A fresh Strapi has no playlists and `--into` needs one, so run the `--url` line first: it creates the playlist and its videos. `<playlist-url>` is a full playlist link, `<playlist-id>` the id of a playlist already in your Strapi, `<video-id>` a video id:

```bash
cd server
pnpm tsx scripts/youtube-single.ts --url "<playlist-url>"
pnpm tsx scripts/youtube-single.ts --into <playlist-id> --video <video-id>
```

The daily sync is one command, with a variant that skips the cache refresh:

```bash
pnpm youtube-sync
pnpm youtube-sync -- --skip-revalidate
```

To back up all content as JSON, fill `backup/.env` from `backup/.env.example`. The script writes one JSON file per content type into a timestamped folder under `backup/data/`:

```bash
cd backup && ./backup-strapi.sh
```

The patterns travel further than the code: `import "server-only"` on any module that holds a secret; a fetch layer that returns an error for a failure and an empty list only for a real empty `200`, with a test; a categoriser with a closed list and permission to return nothing.
