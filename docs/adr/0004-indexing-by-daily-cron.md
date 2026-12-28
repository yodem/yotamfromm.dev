# 0004 Indexing status runs as one daily Vercel cron

Status: accepted (DRAFT, Yotam to confirm). Date: 2026-11-24.

## Context
Google has no API that presses "Request indexing", and Googlebot had not fetched a post in a week.

## Decision
One daily cron (06:00 UTC) pings IndexNow for posts changed in the last two days, inspects every sitemap URL through the URL Inspection API with the reused GA4 service account (read-only scope), and emails only when pages are unindexed after 2 days live. The sitemap is submitted once through the Sitemaps API (write scope). The IndexNow key is served by a route from the env value.

## Rejected options
- Deploy webhook for IndexNow; a daily email every day; an admin page only; a second service account.

## Consequences
No stored state and no new key; Yotam adds one email to Search Console. Merge and deploy allowed once checks pass (Yotam, Q5).

## Sources
docs/plans/2026-11-24-indexing-status.md (Decisions Q1-Q5, D1-D4); commits fd42710, 5e12a8c.
