# Plan: weekly digest with a section per mode (2026-11-18)

Repo: yotam-site. Worktree: /Users/yotamfromm/dev/yotam-site-digest. Branch: feat/digest-sections. Base: b1880b4.
Research: `2026-11-18-newsletter-digest-redesign/facts.md`, `.../research.md` (next to this file).

## In plain words

The weekly email is a flat list today. It becomes one short email with a two-sentence introduction by Yotam, then one
section per mode (philosopher, together, developer), each in its own colours and type from the site. Each section
opens with its newest item, large, with its cover, summary, reading time and a "read" button. The other items follow as
a title and one line. A link to that section on the site closes each section. Only the digest changes: the six other
emails that share the mail layout stay as they are.

## Goal criteria

- G1 Items are grouped by mode in the order philosopher, together, developer; a mode with no items this week is left out.
- G2 Each section has its own character taken from the site's tokens (DESIGN.md): colours, type and composition, not colour alone.
- G3 A two-sentence first-person introduction says what the site is and who Yotam Fromm is (wording approved 2026-11-18).
- G4 Engagement: a featured first item per section (cover, summary, reading time, button that names the action), a section link, a subject that names the top item, a preheader.
- G5 Nothing else changes: the other six mails, the send, the window, idempotency and unsubscribe behave as before.

## Decisions

- Digest-only renderer in a new `web/src/lib/newsletter/digest-mail.ts`; `renderMail` in `web/src/lib/mail/layout.ts` keeps its output. Alternatives: extend `renderMail` with themed blocks. Consequences: the layout's "no colour literals" rule and `web/tests/unit/mail-layout.test.ts:45` keep holding for the six notice mails; the digest reuses layout.ts's `esc` (already exported, layout.ts:70) and gains an `export` on the private `allowedUrl` (layout.ts:73) and `link` helpers, with no behaviour change.
- Email colours live in `web/src/lib/newsletter/mail-palette.json`, each entry named after its DESIGN.md token (e.g. `"philosopher.accent": "#AC3F48"`), and a unit test asserts every value appears in DESIGN.md's token block. Alternatives: hex literals in the `.ts` renderer; CSS variables. Consequences: email clients cannot resolve `var(--token)`, and `web/scripts/check-tokens.mjs` (run in `prebuild`, package.json:9) rejects colour literals in `src/**/*.ts` but does not scan `.json`; the palette cannot drift from the site, because the test fails when it does.
- Table-based layout, inline styles only, no `<style>` block: an outer 100% table and an inner table with `max-inline-size:560px`, padding on cells, `role="presentation"` on layout tables. Alternatives: React Email or MJML. Consequences: works in Gmail and Outlook (research.md §1, §2); no new dependency; `web/tests/unit/digest.test.ts:82` (no `<style|<link`) keeps holding. Apple Mail dark mode is not styled.
- Light design with off-white backgrounds and near-black text, no pure #FFF or #000, so the forced dark-mode inversion in Gmail and Outlook stays readable (Yotam, 2026-11-18). Alternatives: a prefers-color-scheme style block. Consequences: Apple Mail readers in dark mode see the light design.
- Covers: the featured item uses its existing WEBP cover as an absolute https URL (`baseUrl + image.src`) with its `image.alt`, at full section width, inside a cell whose background is the section tint, so Outlook desktop (no WEBP) shows the alt text on a tinted block (Yotam, 2026-11-18). Alternatives: generate JPEG copies; no images. Consequences: no image pipeline change; an item without an image is featured without one.
- Section characters, from facts.md §4 (light tokens): philosopher on `philosopher.bg` (#FAF6EE) with a 4px `philosopher.accent` (#AC3F48) top rule, serif headings (`'Frank Ruhl Libre', 'Noto Serif Hebrew', Georgia, serif`), button `philosopher.accent-2` (#7A1F2B); together on `together.soft` (#E3EEE8) with a 4px teal (#176E5B) top rule, sans headings, the red/teal pair, teal button; developer opens with a dark band (#10161D) in terminal ink (#E3EAF0) and a teal rule, body on #F5F6F2, `'Miriam Libre'` bold heads with a system fallback, monospace reading time, indigo (#4D4DC4) links, `dir="ltr"` and English copy. Text #2A211B on Hebrew sections, #141A20 on developer. One card recipe (radius 22px, 1px line) across all three; no nested cards, no kicker labels (DESIGN.md bans). Alternatives: one neutral style with a coloured label per item (today). Consequences: every text/background pair must pass 4.5:1, checked by a test; Step 2 confirms each hex against DESIGN.md before use.
- Section header: the mode's site name plus its one-line description from `home.doors.*` (web/messages/he.json:154-169; web/messages/en.json `home.doors.developer` for the developer section), no eyebrow. Alternatives: name only. Consequences: copy stays the site's own words.
- Developer section strings (button «Read the post», section link «All developer posts», reading time «N min read») go in en.json under `notify.digest`, with `notify.digest` added to en.json's `_scope`; the Hebrew sections use he.json. Alternatives: Hebrew buttons inside the English section. Consequences: `web/scripts/check-messages.mjs` must still pass, and it is run in Step 2.
- Subject: `mailSubject(t("event"), "<top item title> ועוד N")`, the title alone for one item, and `mailSubject(t("event"))` for no items, keeping the `[host] event: title` shape that `web/tests/unit/mail-layout.test.ts:29` pins (its l.26 renders an empty digest). The top item is the featured item of the first section present. Alternatives: a fixed subject (Yotam chose the top item, 2026-11-18). Consequences: the subject changes each week; `web/tests/unit/admin-newsletter.test.ts:95` (subject contains "3") is updated to the new shape.
- Plain-text twin mirrors the sections (heading, intro, per section: name, each title + URL + summary, section link, unsubscribe), so `web/tests/unit/digest-window.test.ts:81-89` and readers without HTML keep every item. Alternatives: let Resend derive the text from the HTML (research.md). Consequences: the twin is ours to keep in step with the HTML, which the text-twin test pins.
- Challenge: the plan builds a dedicated table-based renderer with three themed sections. Alternatives: the simplest version is grouping the existing `entries` block by mode and adding the intro inside `renderMail`, with no colours. Consequences: that version would not give the sections their own character (G2), which is the point of the request, so it was not chosen; what would make this plan wrong is a real send rendering badly in Gmail, which the owner-only test send in Step 4 settles.

## Changes

- 2026-11-18: Yotam rejected the first build at sign-off ("still looks similar to raw HTML") and asked for a /design-site pass. A direction round (three options: A desk, B contents page, C three doors) replaces the visual Decisions; the chosen option is rebuilt in digest-mail.ts as a new step before Verify. Stitch was tried and returned no screen in ~20 min.
- 2026-11-19: Step 5's hero check grepped the file name in digest-mail.ts, which the site rule in guide-characters.test.ts forbids (only characters.ts names a pose); the image now comes from `MAIL_HERO` in web/src/components/guide/characters.ts and the check runs that test instead.
- 2026-11-19: review round 2 of the go-live resend returned REDESIGN (capped rows starve the batch; quiet-window check outside the lock; full list read per click); Step 8 replaces the loop with one transactional selection.
- 2026-11-19: second REDESIGN (revoking rejected tokens let permanently rejected addresses monopolise every batch). Decision: no token is ever revoked by the resend; every attempt, sent, rejected or uncertain, keeps its token, so the 12h quiet window and the per-address cap schedule all retries. Accepted cost: a rejected or interrupted address is retried after 12h, not on the next click.
- 2026-11-19: single-opt-in review round 2 returned REDESIGN, driven by the welcome-retry machinery. Yotam chose to simplify: the welcome is sent once at signup (or at activate-pending); a failed welcome is logged and not retried, the person still gets every digest. Kept: digest lease id, rejoin-by-link, zero-recipient fix.
- 2026-11-19: Yotam chose to resend confirmation links to pending subscribers at go-live (Step 6, planned after sign-off).

## Insights

- none yet

## Assumptions

- proven: `renderDigest(items, {baseUrl, unsubscribeUrl})` returns `{subject, html, text}` (web/src/lib/newsletter/digest.ts:59-75); it is called by `runDigest` (digest.ts:109,118) and by web/src/lib/newsletter/preview.ts:14.
- proven: renderMail is shared with 6 other mails (facts.md §1), and web/tests/unit/mail-layout.test.ts:45 forbids colour hex in its output.
- proven: web/tests/unit/digest.test.ts:79-88 requires `lang="he"`, `dir="rtl"`, `max-inline-size:560px`, no `<style|<link`, escaped titles; web/tests/unit/admin-newsletter.test.ts:98 requires `max-inline-size:560px` in the preview.
- proven: items carry `mode`, `title`, `summary` (may be empty), `image{src,alt}` (optional) and `body`; `readingMinutes(body)` is at web/src/lib/paths.ts:41-43; covers are `/media/<slug>/cover.webp` (facts.md §3).
- proven: `prebuild` runs check-messages.mjs and check-tokens.mjs (web/package.json:9); check-tokens rejects colour literals in `src/**/*.ts` (web/scripts/check-tokens.mjs:9).
- proven: the routes `/philosopher/`, `/together/`, `/developer/` exist (web/src/app/(philosopher)/philosopher/page.tsx:1, web/src/app/(together)/together/page.tsx:1, web/src/app/(developer)/developer/page.tsx:1).
- inferred: `runDigest` can be driven to an owner-only send with a fixed clock without marking the real week as sent; Step 4 settles it by sending through `deps.mailer` directly, never through `runDigest`.

## Out of scope

- The other six mails and `renderMail`'s output; the subscribe form; the confirmation email.
- JPEG cover copies, a dark-mode style block, tracking pixels, click tracking.
- A full English edition of the digest; per-reader mode preferences.
- A cap on items per section (weekly volume is 1-5 items).

## Review focus

- Escaping: every title, summary, alt text and URL from content passes through the existing escape and URL guards (https only, same-origin http allowed).
- No change to send, window, idempotency or unsubscribe paths (digest.ts outside renderDigest, sender.ts, store.ts, service.ts).
- RTL/LTR: the developer section is `dir="ltr"` inside an RTL email; English titles inside Hebrew sections are wrapped in `<bdi>`.
- Contrast of every text/background pair in the three sections; the palette JSON matches DESIGN.md.

## Step 1: Commit the approved plan and install dependencies [G5]

executor: lead
files: docs/plans/2026-11-18-newsletter-digest-redesign.md, docs/plans/2026-11-18-newsletter-digest-redesign/facts.md, docs/plans/2026-11-18-newsletter-digest-redesign/research.md
Produces the approval commit on feat/digest-sections and `npm ci` in the worktree's web/.

- check: test -z "$(git -C /Users/yotamfromm/dev/yotam-site-digest status --porcelain -- docs/plans)"
- check: test "$(git -C /Users/yotamfromm/dev/yotam-site-digest rev-list --count b1880b4..HEAD -- docs/plans/2026-11-18-newsletter-digest-redesign.md)" -ge 1
- check: test -x /Users/yotamfromm/dev/yotam-site-digest/web/node_modules/.bin/vitest

## Step 2: Palette, strings and the sectioned renderer [G1] [G2] [G3] [G4] [G5]

executor: auto
files: web/src/lib/newsletter/digest-mail.ts (new), web/src/lib/newsletter/mail-palette.json (new), web/src/lib/newsletter/digest.ts, web/src/lib/mail/layout.ts, web/messages/he.json, web/messages/en.json, web/tests/unit/digest.test.ts, web/tests/unit/admin-newsletter.test.ts
Produces `renderDigestMail` in digest-mail.ts per the Decisions; `renderDigest` in digest.ts delegates to it with the same signature and drops the kicker; the palette JSON; new keys under `notify.digest` in he.json (intro text exactly as approved, featured button «לקריאה», section link «לכל הפוסטים ב<name>», preheader) and the developer strings in en.json with its `_scope` entry; layout.ts only gains `export` on existing helpers; the two existing tests updated only where they pin the old subject or kicker.

- check: cd /Users/yotamfromm/dev/yotam-site-digest/web && npx vitest run tests/unit/digest.test.ts tests/unit/admin-newsletter.test.ts tests/unit/mail-layout.test.ts tests/unit/digest-window.test.ts tests/unit/digest-cron.test.ts tests/unit/digest-resume.test.ts
- check: cd /Users/yotamfromm/dev/yotam-site-digest/web && node scripts/check-messages.mjs && node scripts/check-tokens.mjs
- check: git -C /Users/yotamfromm/dev/yotam-site-digest diff --quiet b1880b4 -- web/src/lib/newsletter/sender.ts web/src/lib/newsletter/store.ts web/src/lib/newsletter/service.ts web/src/lib/newsletter/preview.ts
- check: test -z "$(git -C /Users/yotamfromm/dev/yotam-site-digest diff b1880b4 -- web/src/lib/mail/layout.ts | grep -E '^[-+][^-+]' | grep -vE '^[-+][[:space:]]*(export )?(function|const) ')"

## Step 3: Tests for the sections [G1] [G2] [G3] [G4]

executor: auto
files: web/tests/unit/digest-sections.test.ts (new)
Produces tests on `renderDigest` with fixtures in all three modes: section order and omission of an empty mode; the intro text; featured item with absolute https cover URL and alt, reading time and button text; a featured item without image; second items rendered without cover; each section's link to its route; the developer section `dir="ltr"` with English strings; each section uses a different heading font stack and background (composition differs, not colour alone); the subject names the top item for 1, 3 and 0 items and matches `^\[yotamfromm\.dev\] [^:]+(: .+)?$`; the preheader is present; the text twin holds every item URL in section order; a hostile title, summary and alt are escaped; every mail-palette.json value appears in DESIGN.md; every declared text/background pair has a WCAG contrast ratio of at least 4.5.

- check: cd /Users/yotamfromm/dev/yotam-site-digest/web && npx vitest run tests/unit/digest-sections.test.ts
- check: test "$(grep -cE '^[[:space:]]*(it|test)\(' /Users/yotamfromm/dev/yotam-site-digest/web/tests/unit/digest-sections.test.ts)" -ge 12
- check: grep -qE 'contrast' /Users/yotamfromm/dev/yotam-site-digest/web/tests/unit/digest-sections.test.ts

## Step 4: Verify against real content and a real inbox [G1] [G2] [G3] [G4] [G5]

executor: lead
files: none
Runs the full unit suite and the build; renders this week's digest from the published items and a fixture week with all three modes into the session scratchpad and publishes them as one private page for Yotam; with Yotam's go-ahead, sends the fixture digest once to OWNER_EMAIL only through the Resend connector (test mode allows the owner), never through `runDigest`, so no week is marked sent.

- check: cd /Users/yotamfromm/dev/yotam-site-digest/web && npx vitest run --maxWorkers=3
- check: cd /Users/yotamfromm/dev/yotam-site-digest/web && npm run build
- check: manual Yotam opens the rendered digest page and the test email in Gmail and confirms the sections, intro and design match what he meant

## Publish

Approved by Yotam 2026-11-18: after Step 4 passes, the stage-8 review passes and Yotam signs off, merge
feat/digest-sections into main and push origin main (Vercel deploys it). Nothing else is published; the owner-only
test email in Step 4 still waits for its own go-ahead.

## Step 5: Rebuild the renderer to direction A [G2] [G3] [G4]

executor: auto
files: web/src/lib/newsletter/digest-mail.ts, web/src/lib/newsletter/mail-palette.json, web/messages/he.json, web/messages/en.json, web/tests/unit/digest-sections.test.ts, web/tests/unit/digest.test.ts
Produces the email of `2026-11-18-newsletter-digest-redesign/direction.md` (option A, prototype `options-gen.py`): desk masthead with the hero image, About portrait with a rose outline beside the intro, the three mode bands, non-featured items as a title link plus one summary line with no button, Developer as a dark terminal window. Data-driven from items as before; same guards, RTL/LTR rules and text twin.

- check: cd /Users/yotamfromm/dev/yotam-site-digest/web && npx vitest run tests/unit/digest-sections.test.ts tests/unit/digest.test.ts tests/unit/admin-newsletter.test.ts tests/unit/mail-layout.test.ts tests/unit/developer-english.test.ts tests/unit/digest-window.test.ts tests/unit/digest-cron.test.ts tests/unit/digest-resume.test.ts
- check: cd /Users/yotamfromm/dev/yotam-site-digest/web && node scripts/check-messages.mjs && node scripts/check-tokens.mjs
- check: grep -q 'media/me/yotam.webp' /Users/yotamfromm/dev/yotam-site-digest/web/src/lib/newsletter/digest-mail.ts
- check: cd /Users/yotamfromm/dev/yotam-site-digest/web && npx vitest run tests/unit/guide-characters.test.ts
- check: manual Yotam compares the rendered email with option A and confirms it matches

scope-ok: docs/plans/2026-11-18-newsletter-digest-redesign/options-gen.py the throwaway generator of the three review-round options, kept as the visual source of direction A
scope-ok: web/src/components/guide/characters.ts exports MAIL_HERO so the email takes its illustration from the one mode-to-character mapping (guide-characters.test.ts rule)
scope-ok: docs/decisions.md the design-site review round answer, logged verbatim as the skill requires
scope-ok: docs/plans/2026-11-18-newsletter-digest-redesign/design-report.md the direction stage's reference report
scope-ok: docs/plans/2026-11-18-newsletter-digest-redesign/direction.md the chosen direction, input to Step 5

## Step 6: Resend confirmation links to pending subscribers at go-live [G5]

executor: auto
files: web/src/lib/newsletter/store.ts, web/src/lib/newsletter/service.ts, web/src/app/api/admin/newsletter/route.ts, web/src/app/admin/newsletter/page.tsx, web/messages/he.json, web/tests/unit/newsletter-resend-pending.test.ts (new), web/tests/unit/admin-newsletter.test.ts
Produces an owner-only admin action (intent `resend-pending`) that, only when NEWSLETTER_LIVE=1 and mail is configured, sends each pending subscriber one fresh confirmation link through the existing token issue and per-address cap (no subscriber is ever activated without clicking). The admin page shows the button with the pending count only in live mode.

- check: cd /Users/yotamfromm/dev/yotam-site-digest/web && npx vitest run tests/unit/newsletter-resend-pending.test.ts tests/unit/admin-newsletter.test.ts tests/unit/newsletter-store.test.ts tests/unit/newsletter-routes.test.ts
- check: test "$(grep -cE '^[[:space:]]*(it|test)\(' /Users/yotamfromm/dev/yotam-site-digest/web/tests/unit/newsletter-resend-pending.test.ts)" -ge 5
- check: cd /Users/yotamfromm/dev/yotam-site-digest/web && node scripts/check-messages.mjs

## Step 7: Close the deferred digest review findings [G4] [G5]

executor: auto
files: web/src/lib/newsletter/digest-mail.ts, web/src/lib/newsletter/digest.ts, web/src/lib/newsletter/preview.ts, web/tests/unit/digest-sections.test.ts
Produces: the masthead date follows the run's `now` (runDigest and the preview pass it); items render with their own `lang`/`dir` inside the developer section; an Outlook (MSO) fixed-width centred wrapper around the 560px column; cover and masthead images accept http only on the base URL's own origin, https elsewhere.

- check: cd /Users/yotamfromm/dev/yotam-site-digest/web && npx vitest run tests/unit/digest-sections.test.ts tests/unit/digest.test.ts tests/unit/admin-newsletter.test.ts tests/unit/mail-layout.test.ts tests/unit/digest-window.test.ts tests/unit/digest-cron.test.ts tests/unit/digest-resume.test.ts tests/unit/guide-characters.test.ts
- check: grep -q 'if mso' /Users/yotamfromm/dev/yotam-site-digest/web/src/lib/newsletter/digest-mail.ts
- check: test "$(grep -cE 'padding-block|padding-inline|margin-block|margin-inline|border-block|inline-size' /Users/yotamfromm/dev/yotam-site-digest/web/src/lib/newsletter/digest-mail.ts)" = 0

## Step 8: Resend v2, selection and token issue in one transaction [G5]

executor: subagent claude-opus-5-5
files: web/src/lib/newsletter/store.ts, web/src/lib/newsletter/service.ts, web/src/app/api/admin/newsletter/route.ts, web/src/app/admin/newsletter/page.tsx, web/tests/unit/newsletter-resend-pending.test.ts
Produces a store method that, in one transaction, picks the next pending subscribers that are under the per-address cap and have no confirmation token in the quiet window (ORDER BY id, LIMIT batch, rows locked with FOR NO KEY UPDATE under a global resend lock), inserts their tokens, and returns them; mails go out after commit, and every attempt keeps its token (sent, rejected or uncertain), so the quiet window and the cap schedule retries; `remaining` is one aggregate count with the same predicate. Replaces the per-row loop of Step 6 (review round 2 REDESIGN, 2026-11-19).

- check: cd /Users/yotamfromm/dev/yotam-site-digest/web && npx vitest run tests/unit/newsletter-resend-pending.test.ts tests/unit/admin-newsletter.test.ts tests/unit/newsletter-store.test.ts tests/unit/newsletter-routes.test.ts tests/unit/newsletter-atomic.test.ts tests/unit/newsletter-stress.test.ts
- check: grep -q 'listPending' /Users/yotamfromm/dev/yotam-site-digest/web/src/lib/newsletter/service.ts && exit 1 || exit 0
- check: test "$(grep -cE '^[[:space:]]*(it|test)\(' /Users/yotamfromm/dev/yotam-site-digest/web/tests/unit/newsletter-resend-pending.test.ts)" -ge 12
scope-ok: web/content/images.proposed.json the staged cover proposal for draft ethics-beyond-the-divide, so the images-proposed test passes (Yotam asked to finish every open item, 2026-11-19)
scope-ok: web/scripts/images/briefs.json the image brief for that draft (same reason)
scope-ok: web/scripts/images/proposed/ethics-beyond-the-divide/cover.prompt.txt the staged cover's prompt, never public
scope-ok: web/scripts/images/proposed/ethics-beyond-the-divide/cover.webp the staged cover, never public, awaiting Yotam's approval
scope-ok: web/src/lib/newsletter/config.ts RESEND_PENDING batch and quiet-window constants for the go-live resend

## Step 9: Single opt-in: the form subscribes, one welcome email [G5]

executor: subagent claude-sonnet-5-5
files: web/src/lib/newsletter/service.ts, web/src/lib/newsletter/store.ts, web/src/app/api/newsletter/subscribe/route.ts, web/src/app/api/admin/newsletter/route.ts, web/src/app/admin/newsletter/page.tsx, web/messages/he.json, web/messages/en.json, web/tests/unit/newsletter-resend-pending.test.ts
Produces (Yotam, 2026-11-19: "anyone who clicked the button should be automatic signed in ... just one email"): submitting the form makes the address active at once and sends one welcome email with an unsubscribe link (only on the transition to active; an already-active address gets nothing and the response is the same); the admin action becomes «אישור הממתינים (N)», which activates every pending subscriber and sends each the welcome email; no confirmation emails, no reminders, no scheduled job. Old confirm links keep working.

- check: cd /Users/yotamfromm/dev/yotam-site-optin/web && npx vitest run --maxWorkers=2
- check: cd /Users/yotamfromm/dev/yotam-site-optin/web && node scripts/check-messages.mjs && npx tsc --noEmit -p .
- check: manual Yotam submits the form with a test address, gets the welcome email, and sees it counted as active
