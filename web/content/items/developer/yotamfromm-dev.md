---
mode: developer
type: project
title: "yotamfromm.dev (this website)"
summary: "The site you are reading: a Next.js app with a developer side in English and a philosopher side in Hebrew, a content pipeline that checks numbers and quotes in code, and gates that fail the build. What it is made of, how a page goes live, which checks it enforces, what I re-ran today and what I did not."
category: websites
tags: [nextjs, content-pipeline, testing, accessibility]
lang: en
status: published
outcome: active
publishedAt: "2026-10-29"
createdAt: "2026-10-25"
updatedAt: "2026-11-04"
comments: false
sample: false
source: { kind: manual, ref: "GH yodem/yotam-site at e2be815 (README, DESIGN.md, web/package.json, web/src/i18n/routing.ts, web/scripts/content/, .claude/commands/content/, docs/setup/publishing.md, ops/dev-server/INSTALL.md)", note: "Current state, checked 2026-11-04: vitest on tests/unit/cards.test.tsx and tests/unit/messages-icu.test.ts 2 files, 16 tests passed; tsc --noEmit clean from web/ (the repo-root form npx tsc --noEmit -p web finds no compiler); check-messages ok 1393 keys; check-tokens ok 167 tokens; test-gates.sh 7 cases ok. Full unit suite, Playwright suite and build not run." }
image: {"src": "/media/yotamfromm-dev/cover.webp", "alt": "A drafting table with a ruled plan sheet pinned to it and a set square resting on a stack of cards", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): yotamfromm.dev (this website)\nCentral idea: The personal site itself, built plan first: a content pipeline and tests that check quotes and numbers in code before anything is published.\nShow this one concrete image from the text: a small wooden drafting table with a ruled plan sheet pinned to it and a set square lying on a stack of three index cards\nWhy this image (the sentence or idea it illustrates): the site is planned and gated by checks before it is built or published\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

`yotamfromm.dev` is my personal site and the repository `yodem/yotam-site` that builds it. It is a Next.js app with three modes: a developer side in English, written left to right; a philosopher side in Hebrew, right to left; and a shared side called together, also in Hebrew. A content pipeline drafts new pages in my voice and checks their numbers or quotations in code, and a set of gates fails the build when a rule is broken. The one command to work on it is the dev server, run from the `web` folder.

```bash
npm run dev        # next dev
```

This page describes the site as it is now: what it is made of, how a page gets from an idea to live, which checks it enforces on itself, what I re-ran today and what I did not, and what is stale or unproven. It is kept up to date rather than told as a history. The page you are reading went through the same checks as any other developer page.

## What the site is

I work in two fields that rarely share a room: building software with coding agents, and Jewish philosophy. The site gives each its own side and holds both to one standard, which is that every claim is checked and every number can be traced. The developer side holds posts and project pages like this one. The philosopher side holds essays with quotations. Together is where the two meet, and there is one newsletter across all of them.

The language follows the mode. In `web/src/i18n/routing.ts` there are two locales, `he` and `en`, no locale appears in any URL, and a function called `localeOfMode` returns English for the developer mode and Hebrew for everything else. The root layout sets the `lang` and `dir` attributes from it, and every shared component reads the catalogue of the page's mode. A developer item written in Hebrew is still allowed: it renders inside the English section with its own `lang` and `dir`.

The app lives in `web/`, which is the Vercel root directory. It uses Next.js, React, next-intl for the text catalogues, NextAuth for the admin sign-in, a Neon Postgres database for the few things that need one, and Resend, reached through its HTTP API, for mail. The exact versions are pinned in `web/package.json`, for example `"next": "16.4.2"` and `"react": "19.3.0"`. Content is plain Markdown, one file per item, under `web/content/items/<mode>/<slug>.md`, with a front matter block that a zod schema validates. Besides items, `web/content/` holds the CV facts I have approved, the labels and topics, and the pages that explain how I work.

The look is governed by a contract, not by taste at the time. `DESIGN.md` at the repository root holds the tokens for colour, spacing and type, a copy sits in `web/DESIGN.md`, and a script checks that the stylesheets use only those tokens. Any page is also available as plain Markdown: add `.md` to its address and a rewrite serves the text without the chrome, which is what an agent or `curl` wants. The site also serves `llms.txt` and `llms-full.txt`.

## From idea to live

New content is written through a pipeline of commands in Claude Code, kept in `.claude/commands/content/`. The steps are ideate, sources, thesis, evidence, outline, draft, cite-check, image, label, publish-check and revise, and there is an optional twelfth that turns a post into a short Facebook text for me to post myself. Each mode has its own voice file under `voice/`. The thesis step takes my words verbatim, because I never want the model to write what I believe, and the outline step waits for me to approve each claim.

The deterministic parts are code and exit codes, in `web/scripts/content/pipeline.mjs`, not model judgement. Running it with no arguments lists its commands: checking a draft's quotes against Sefaria, checking that the thesis appears verbatim, checking that every number in a developer draft traces to an approved fact or a repo excerpt, writing a draft file, listing what still blocks a draft, and diffing my rewrite against the draft. The pipeline never writes `status: published`, and there is no flag for it. A draft becomes public only when I click publish in the admin.

Saving in the admin on the live site becomes one commit on `main` of the repository. Vercel is connected to the repo and redeploys on that commit, and the publishing guide says the change is live within a couple of minutes. If the build fails, Vercel keeps serving the last good deployment. The admin runs the public-safety scan before it publishes, because the build itself does not run it.

I designed a weekly job that would run the pipeline on my dev server, but never switched it on, and removed it in December 2026. I start each draft myself.

## The checks it enforces on itself

The checks come in layers, and each layer has one job.

The cheapest layer is the build. `npm run build` runs `check-messages.mjs` and `check-tokens.mjs` first, through the `prebuild` hook, then `next build`. The first demands key-for-key parity between the English and Hebrew message catalogues inside its scope. The second fails when a stylesheet or component uses a colour or length that is not a design token. Because the build loads every content item through its schema while it prerenders, a malformed item also fails it.

The content gates differ by mode. For the philosopher side, a script compares every quotation word for word against its source. For the developer side the check is on numbers and commands. Any number in a draft has to appear in a repo file or an approved fact, and a rewrite may drop a number but never invent one. `commands-trace.mjs` requires every line of a shell or prompt block on a page to appear in a named source file, so a page cannot show a command the repository does not contain; a line with a placeholder in angle brackets is exempt. All of these are plain code and no model.

`prose-shape.mjs` holds the shape of a page. For an English developer page it allows at most 10 headings, 12 list items, 3 tables, 6 quotes and 10 bold labels, wants at least three quarters of the words to be prose, and keeps the prose between 1,200 and 3,000 words. It allows no dashes and rejects a short list of stock phrases. Fenced code is exempt, so real commands do not count against the page. Hebrew pages have their own, tighter limits.

Then there are the test suites. The unit tests run with vitest and cover the schema, the redirects, the admin guards, the pipeline gates and the corpus itself, so adding a page means adding something the suite reads. The end-to-end tests run with Playwright and axe for accessibility, in separate projects named `bare`, `phone`, `desktop` and `stub`, so the same pages are checked at phone and desktop widths. A safety scan looks for host names, addresses, home paths and tokens in the built public content, and `test-gates.sh` tests the scan itself with cases that must pass and cases that must fail.

## What is checked and working

I re-ran the cheap checks today from the repository at its latest commit. I did not run the full unit suite, the end-to-end suite or a build, because they are slow.

**The two targeted unit files pass.** I ran vitest on two files only, `tests/unit/cards.test.tsx` for the cards on the index pages and `tests/unit/messages-icu.test.ts` for the message catalogues. Both passed, 16 tests in total.

**The type check passes.** TypeScript exits cleanly and prints nothing. It must run from the `web` folder, because that is where the compiler is installed; run from the repository root as `npx tsc --noEmit -p web`, `npx` does not find the compiler and prints a notice instead.

**The build's first two gates pass.** `check-messages.mjs` reported 1393 keys in `en.json` and `he.json`, and `check-tokens.mjs` reported 167 tokens with `tokens.css` matching `DESIGN.md`.

**The gate self-test passes.** `test-gates.sh` ends with "gates ok: 7 cases", which includes the drift comparison and the safety scan on clean and dirty folders.

**The test tree is large.** The unit folder holds 162 test files and the end-to-end folder holds 45 files of Playwright specs. I counted the files; I did not run them.

## What is not working, or not proven

I did not run the whole unit suite, the end-to-end suite or the build for this page, so I do not claim they pass at this commit. They are the checks that decide whether a page is ready; the narrower pipeline command that lists blockers answers only whether the pipeline has what it needs.

I have no measured accuracy for the pipeline's fact check, and no count of how many drafts it has stopped. The gates exist and run, but a long record would be a different claim.

The README is behind the code. It calls the site Hebrew-first with one locale, while the code has two locales and an English developer section. It lists the layout and commands correctly, so I trust the code where they disagree.

Some end-to-end sweeps with axe are slow under full-suite load and are marked slow rather than skipped.

## Do I use it

Yes. It is the site you are reading, it is live, and every page on it goes through these gates before I publish. The outcome is active.

## Run it and copy the approach

You do not need my stack to copy the approach. You need three habits: a contract for your design, gates that exit nonzero, and one command that runs everything before you call a page done.

To run the site from a clone, from the `web` folder:

```bash
npm ci
npm run dev        # next dev
npm test           # vitest
npm run test:e2e   # playwright
npm run build      # checks messages and tokens, then next build
```

Secrets live in git-ignored `.env*` files and are described in `docs/setup/keys.md`. Setup guides for Vercel, Neon, Resend, GA4, GitHub OAuth, publishing and the dev server are in `docs/setup/`.

To run two of the content gates on any Markdown file, point them at the file. The first checks the shape of a page, the second checks that every number in a new file appears in a reference file. Both exit zero on a pass and nonzero on a failure, so they drop into a pre-commit hook or a CI step:

```bash
node web/scripts/content/prose-shape.mjs <item.md>
node web/scripts/content/numbers-trace.mjs <new.md> <reference>
```
