---
last-reviewed: 2026-12-18
covers:
  - README.md
  - web/messages/he.json
  - web/content/items
  - voice
---
# Product: yotam-site

Yotam answered the bootstrap questions on 2026-11-25. Lines still marked `inferred:` are not confirmed.

## What
Yotam Fromm's personal site, https://yotamfromm.dev (source: README.md). Hebrew-first (RTL default) with English for the
developer section. Three modes: developer (`/developer`), together (`/together`), philosopher (`/philosopher`), plus one
newsletter, comments, an admin editor, a CV and agent-readable outputs (`llms.txt`, `/api/md`).
Lists show pieces by the day they were created, and a reader can sort a section by newest, oldest or most read.
Readers can search every published piece, in Hebrew and English (`/search/`, `/developer/search/`). The search runs in the browser and no query is sent or logged.

## For whom
- Main audience: humanities students and academics who want to learn to use AI well. Widened to anyone who wants to use AI correctly; academic life stays the focus (Yotam, 2026-11-25).
- The site reflects the tools and work Yotam uses; sometimes it presents tools he does not use because readers ask him to add them.
- Coding agents also read it (llms.txt, markdown endpoints, plan 2026-10-29-agent-analytics).
- Yotam himself, as author and editor through `/admin` and the `/content` pipeline.

## Why
README.md: "here I write about philosophy, technology and what lies between them, and build tools for agents" (site About copy). inferred: one home for his writing, a CV and a newsletter that he owns, replacing the earlier Astro two-mode build (v2).

## Success
- Positive reader feedback, by email or message (Yotam, 2026-11-25).
- Engagement analytics that show real reading: read depth and link clicks. These exist in code: GA4 events for scroll depth (25/50/75/100) and clicks (`web/src/lib/analytics/`), loaded only after consent and only when `NEXT_PUBLIC_GA_ID` is set (docs/setup/ga4.md), plus Vercel analytics. Not verified from the repo: that the id is set in production and that the numbers are reviewed.
- Gap: no recorded target or review routine for these numbers or for reader feedback.
- Posts are found in search (plan 2026-11-24-indexing-status tracks IndexNow and Search Console).
- Every public claim traces to the personal Trove and passes the public-safety gate (docs/plan.md goal; `web/scripts/safety-check.sh`).

## Non-goals
- No paid content, no third-party ads, no multi-author platform.
- Nothing private from the Trove is published; a private-name denylist fails closed (plan 2026-11-19-yotam-site-data-and-trove-sync).

## Quality bar
- Design tokens come from DESIGN.md only; `web/scripts/check-tokens.mjs` gates the build.
- Hebrew and English message keys stay in step (`web/scripts/check-messages.mjs`, run in `prebuild` and the pre-push hook).
- Accessibility checked with axe in Playwright (devDependency @axe-core/playwright); WCAG AA is the target (Yotam, 2026-11-25).
- Unit tests (vitest) and e2e (Playwright) pass before merge.
