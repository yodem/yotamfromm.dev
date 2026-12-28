# 0001 Content relations live in files, Neon keeps runtime data only

Status: accepted (DRAFT, Yotam to confirm). Date: 2026-11-19.

## Context
Tags, series and body links needed a graph. About 300 tag links, 82 category links, 46 series links and 21 body links fit in memory.

## Decision
Relations stay in content files and are computed at build time; Neon stores runtime data only.

## Rejected options
- Content tables in Neon as the source, edited in the admin.
- A derived Neon index upserted at publish.

## Consequences
Builds never read Neon and previews need no database branch. A derived index becomes worth it only when a request-time feature needs relations.

## Sources
docs/plans/2026-11-19-yotam-site-data-and-trove-sync.md (Decisions; Yotam, Q3).
