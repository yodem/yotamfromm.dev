# 0008 Search runs in the browser

Status: accepted. Date: 2027-01-01.

## Context
Readers should find any published piece by a word, in Hebrew and English, whatever the points, final letters,
quote marks or one attached prefix, and no query should reach a server.

## Decision
The build writes two static files from `getPublished` (`/search-index/meta.json` and `text.json`). The browser loads
them and searches in a Web Worker with our own matcher (`web/src/lib/search/`, built on `normalize.ts`). Nothing is logged.

The words never stay in the address, which any script on the page reads. They live in `history.state`, beside Next's
own keys, so a reload and Back restore them. An address that arrives with `#q=` (an old shared link, the phone menu)
is read and cleared before analytics runs. GA4 is off on search pages (`ga-disable-<id>`), and the tag is not loaded
there. As a second layer, Vercel's `beforeSend` and our GA4 events drop any fragment.

## Rejected options
- Pagefind: in a test it missed words behind prefixes, final letters and quote marks.
- Postgres on Neon: no Hebrew stemming, and the server would see every query.
- Semantic search: not now.
- Words kept after `#q=`, with the requests scrubbed as they leave: two reviews found ways round the scrubbing
  (a `Request` body, double encoding, image requests).

## Consequences
The address bar no longer shows a search to copy or share. GA4 counts no visit to a search page; Vercel still does.
A script that read `history.state` and sent it would carry the words; we know of none, and cannot see inside the hosted
ones. The text file grows with the writing; every search page loads it. We keep the Hebrew rules ourselves.

## Sources
`docs/plans/2027-01-01-site-search.md`; ticket #18.
