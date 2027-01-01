# 0008 Search runs in the browser

Status: accepted. Date: 2027-01-01.

## Context
Readers should find any published piece by a word, in Hebrew and English, whatever the points, final letters,
quote marks or one attached prefix, and no query should reach a server.

## Decision
The build writes two static files from `getPublished` (`/search-index/meta.json` and `text.json`). The browser loads
them and searches in a Web Worker with our own matcher (`web/src/lib/search/`, built on `normalize.ts`). The words
stay after `#q=` in the address. No measurement request may carry them: Vercel's events lose the fragment in
`beforeSend`, our GA4 events set the address without it, and what the GA4 tag sends on its own is cut as the request
leaves (`guardTransport` in `AnalyticsCore.ts`). Nothing is logged.

## Rejected options
- Pagefind: in a test it missed words behind prefixes, final letters and quote marks.
- Postgres on Neon: no Hebrew stemming, and the server would see every query.
- Semantic search: not now.
- Relying on GA4's "browser history events" setting: it lives outside the repo.

## Consequences
The text file grows with the writing; every search page loads it. We keep the Hebrew rules ourselves. The guard
depends on gtag.js sending through `sendBeacon`, `fetch` or `XMLHttpRequest`. We learn nothing about what readers
search for.

## Sources
`docs/plans/2027-01-01-site-search.md`; ticket #18.
