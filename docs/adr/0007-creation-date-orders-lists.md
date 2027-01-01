# 0007 The creation date orders every list

Status: accepted. Date: 2027-01-01.

## Context
Lists followed `publishedAt`, and project cards showed `updatedAt`. Projects bunched on the week their pages were
written, and twenty imported posts carried the last edit of their source file.

## Decision
Items carry an optional `createdAt`, and `createdApprox: true` when it is an estimate (shown as month and year).
`createdOf(item)` (`web/src/lib/created.ts`) falls back to `publishedAt`. One order (`byCreated`) serves every
reader-facing list, and cards show the same day. A new item takes the earlier of today and its publication date;
edits, publishing, draft rewrites and re-imports keep it.

Section, category and mode tag indexes let a reader choose newest, oldest or most read (`?sort=`). The pages stay
static and newest first; the browser reorders. Most read uses all-time view counts, with no new endpoint.

`publishedAt` and `updatedAt` keep their jobs: feeds, digest, sitemap, IndexNow and page metadata.
A publication day that is the estimated creation day never goes out as an exact date: no RSS `pubDate`, no sitemap
`lastModified` without `updatedAt`, and `YYYY-MM` or nothing in JSON-LD, `publishedTime` and the Markdown and text
twins. The feed order, IndexNow and the digest still use `publishedAt`.

## Rejected options
- Ordering by publication date and only correcting the dates: an edit of that date would still move a piece.
- Server sorting by query parameter: the pages would stop being static.
- Views over the last 90 days: needs a new endpoint for almost the same order today.

## Consequences
The admin list still shows the publication date. RSS keeps its own publication order. If readers make
fewer than five sort choices a month by 2027-04-01, the control goes and the date rule stays.

## Sources
`docs/plans/2027-01-01-order-and-sort.md`; ticket #17.
