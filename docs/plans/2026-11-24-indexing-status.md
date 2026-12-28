# Indexing status: IndexNow pings and a daily Google index report (2026-11-24)

repo: yotam-site
worktree: /home/user/dev/wt/ys-indexing
branch: feat/indexing-status
base: 7d8a1030940416f6f9d5eb4f7e8a0d78d7d58cf3
kind: feature
page: https://claude.ai/artifact/private-page

## In plain words
Chrome on Android hides "Listen to this page" on the blog posts, and Googlebot has not fetched a post in a week. Google
has no API that presses "Request indexing", so the site does what it can by itself. Every morning one cron job pings
IndexNow (Bing, Yandex and others) for posts changed in the last two days, asks Google's URL Inspection API about every
public URL, and emails Yotam the pages Google has not indexed (live for more than two days), with a Search Console link
for each. Once, the sitemap is submitted to Search Console through its API (Yotam's Q4 note: one submission is enough,
Google rereads it from then on).

## Goal criteria
- G1 Posts changed in the last two days are sent to IndexNow by the daily run (up to three runs per change), after they are live, and the key file is served at the site root.
- G2 Once a day every public URL is inspected through the Search Console URL Inspection API with the reused service account.
- G3 Yotam gets one email listing the pages that are not indexed and have been live for more than two days; no email when there are none.
- G4 The sitemap is submitted to the Search Console property once, through the Sitemaps API.
- G5 The job runs on Vercel on a daily schedule, guarded by CRON_SECRET, and the env names and setup docs are in the repo.

## Decisions
- Q1 When should the site ping IndexNow? Decision: A From the daily cron, posts changed in the past two days. Alternatives: B From a Vercel deploy webhook, right after each deploy; C No IndexNow; only the Google report. Consequences: One small job, no stored state, and a ping only after the post is live. If skipped: Bing keeps finding posts only when it recrawls the sitemap, often days later.
- Q2 Where should the 'not indexed' report go? Decision: A Email only when something is not indexed. Alternatives: B A daily email every time, even when all is fine; C An admin page only, no email; D Email when something is wrong, plus an admin page. Consequences: No noise on good days; one list with direct links on bad days. If skipped: The check runs but nobody sees its result.
- Q3 Which Google account should the check use? Decision: A Reuse the GA4 service account, read-only Search Console scope. Alternatives: B Create a separate service account just for Search Console. Consequences: No new key to create or store; you add one email address in Search Console. If skipped: A new service account means a new key, a new Vercel secret and a new rotation to remember.
- Q4 Should the job also resubmit the sitemap to Google when a new post appears? Decision: B Yes, resubmit the sitemap when a new post appears (needs Full user and the write scope). Alternatives: A No, stay read-only. Consequences: The robot can never change anything in Search Console. If skipped: Nothing is lost; Google rereads the sitemap anyway, just on its own schedule. Yotam: "Doesn't need to be that you submit it only once, and then it automatically picks it up. I just forgot to set up the search engine for Google Search Console, so please do it. "
- Q5 May I merge the PR and let Vercel deploy it once review and checks pass? Decision: B Merge and deploy on my own once everything passes. Alternatives: A Draft PR, I merge after your go-ahead. Consequences: You see the PR and the review before anything goes live. If skipped: Nothing ships until you merge it yourself.
- D1 Which URLs to inspect: Every public page in the sitemap (default kept). Alternatives: Blog posts and articles only. Consequences: a small call, changeable later.
- D2 When the job runs: Daily at 06:00 UTC (08:00 Israel) (default kept). Alternatives: Daily at 03:00 UTC. Consequences: a small call, changeable later.
- D3 How the IndexNow key is served: A route that answers /<INDEXNOW_KEY>.txt from the env value (default kept). Alternatives: A committed file in web/public. Consequences: a small call, changeable later.
- D4 Fresh-page grace: Report a page only after it has been live 2 days (default kept). Alternatives: Report every unindexed page right away. Consequences: a small call, changeable later.
- Challenge: It replaces a manual, forgettable Search Console round with a daily job that pings what it can and lists what only you can click. Alternatives: The simplest version is a calendar reminder to open Search Console's Pages report weekly; no code, but it relies on memory and shows no per-post crawl dates. Consequences: If Listen to this page turns out not to depend on indexing, the report still keeps the posts findable in search, but the Chrome option stays missing and needs its own investigation.

## Changes
- scope-ok: docs/plans/2026-11-24-indexing-status/facts.md the Read move's facts file, committed with the plan
- scope-ok: docs/plans/2026-11-24-indexing-status/research.md the Read move's research file, committed with the plan
- scope-ok: docs/plans/2026-11-24-indexing-status/page.html the published plan page, kept beside page.json
- Builder 2 added indexnow "none" (key valid, nothing changed in 2 days) beside "skipped"; kept, it is a clearer summary.

## Insights
- First live run (2026-11-24 19:35 UTC): URL Inspection took about 6 s per call, so 4 in parallel inspected 156 of 351 URLs in the 250 s budget (195 uninspected, mail sent by the 10% rule). Concurrency raised to 10, still far under 600/min. The 'inferred' timing assumption was wrong at 4.

## Assumptions
- proven: publishing is a commit on main plus a Vercel deploy, so a ping at save time races the deploy; the cron reads the deployed build's content, so anything it pings is live (web/src/lib/cms/editor/flush.ts:8, docs/setup/publishing.md:1-14).
- proven: the cron pattern is GET with Authorization Bearer CRON_SECRET via cronSecret(), constant-time compare, 503 when unset, 401 when wrong (web/src/app/api/cron/digest/route.ts:12-22).
- proven: a cron route that reads content needs an outputFileTracingIncludes entry keyed without a trailing slash (web/next.config.ts:72), and publicRoutes also reads content/how-i-work at runtime (web/src/lib/routes.ts:54, web/src/components/developer/how-i-work/components.ts:83-95).
- proven: Google credentials load from GA4_SA_KEY_B64 or GOOGLE_APPLICATION_CREDENTIALS with the analytics scope fixed (web/src/lib/analytics/ga4-token.ts:12-42, web/src/lib/analytics/ga4.ts:10).
- proven: the proxy rewrites every .txt path outside REAL_TXT to the page twin, so a key file must be mapped before that branch (web/src/proxy.ts:12-23).
- proven: every env var read in src, scripts or next.config.ts must be listed empty in web/.env.example with a purpose comment above it (web/tests/unit/env-example.test.ts:40-69).
- proven: sendMail returns false instead of throwing when mail is unconfigured, and mails ownerEmail() (web/src/lib/notify.ts:13-23, web/src/lib/email.ts:71).
- proven: siteUrl() falls back to the deployment URL or a placeholder when SITE_URL is unset (web/src/lib/site.ts:28-31).
- proven: item dates are date-only, so a two-day window pings a changed post on up to three daily runs (web/src/lib/schema.ts:14).
- proven: the live sitemap lists 351 URLs; the URL Inspection quota is 2,000 a day and 600 a minute per property (docs/plans/2026-11-24-indexing-status/research.md:19; sitemap count read live 2026-11-24).
- proven: IndexNow accepts a bulk POST to https://api.indexnow.org/indexnow with host, key, keyLocation, urlList and answers 200 or 202 on success, 429 when throttled (docs/plans/2026-11-24-indexing-status/research.md:9-12).
- proven: the Sitemaps API submit is PUT webmasters/v3/sites/{siteUrl}/sitemaps/{feedpath} and needs the webmasters (write) scope (docs/plans/2026-11-24-indexing-status/research.md:45).
- proven: Yotam's Q4 note asks for one submission, not one per post, and says the Search Console setup was missed; docs/setup/search-console.md:11 records a 2026-10-28 submit, so the script reads the sitemap status first and resubmitting is harmless (docs/plans/2026-11-24-indexing-status/page.json Q4).
- inferred: a service account added as a Full user, with the Search Console API enabled in its Cloud project, can call URL Inspection and Sitemaps submit on the sc-domain property; settled by Step 7.
- inferred: 351 inspections with 4 in parallel finish inside a 250 s budget under a 300 s maxDuration on the current Vercel plan; settled by Step 7.
- inferred: Listen to this page returns once a post is indexed; not documented anywhere, and the daily report makes it observable.

## Out of scope
- Pressing Request indexing automatically (no API for normal pages).
- The Indexing API for blog posts (Google limits it to job postings and livestreams).
- Changing the post layout for Listen to this page before the report shows whether indexing brings it back.
- An admin page for the report.

## Review focus
- The cron secret check, and that no Google or IndexNow error text or key reaches a response, a log line or the email.
- That the write scope appears only in the one-off script, never under web/src.
- Vercel timing: concurrency, per-request timeout, the 250 s budget and maxDuration.
- Failure honesty: inspection errors are never reported as not indexed; a needed mail that failed is a non-200.

## Step 1: Commit the plan [G5]
executor: lead
files: docs/plans/2026-11-24-indexing-status.md, docs/plans/2026-11-24-indexing-status/page.json
Produces: the approval record.
- check: git -C /home/user/dev/wt/ys-indexing log -1 --format=%s -- docs/plans/2026-11-24-indexing-status.md
- check: test -z "$(git -C /home/user/dev/wt/ys-indexing status --porcelain -- docs/plans/2026-11-24-indexing-status.md)"

## Step 2: Google token for any scope [G2] [G4]
executor: auto
files: web/src/lib/analytics/ga4-token.ts, web/tests/unit/google-token.test.ts (new)
Produces: googleAccessToken(scope) beside ga4AccessToken, which now calls it with GA4_SCOPE; same key loading, same fixed error strings (the existing ga4-token-mocked test keeps passing unchanged).
- check: cd /home/user/dev/wt/ys-indexing/web && npx vitest run tests/unit/google-token.test.ts tests/unit/ga4-token-mocked.test.ts
- check: cd /home/user/dev/wt/ys-indexing/web && npx vitest run tests/unit --reporter=dot

## Step 3: IndexNow key route and client [G1]
executor: auto
files: web/src/lib/seo/indexnow.ts (new), web/src/app/indexnow-key/route.ts (new), web/src/proxy.ts, web/.env.example, web/tests/unit/indexnow.test.ts (new)
Produces: changedSince(items, now, days=2) over updatedAt or publishedAt; pingIndexNow(urls, key, origin) sending one bulk POST with host, key, keyLocation and returning {status} only (never the body; 429 and 5xx are returned, not retried); a key route answering the key as text/plain, 404 when INDEXNOW_KEY is unset or not 8-128 of a-z A-Z 0-9 dash; the proxy maps exactly /<INDEXNOW_KEY>.txt to that route with new URL("/indexnow-key/", req.url), only when the key is non-empty, before the twin branch; INDEXNOW_KEY in .env.example with its comment. Tests cover the window boundary, the request body, the key route, the proxy mapping, and that another .txt path still goes to the twin.
- check: cd /home/user/dev/wt/ys-indexing/web && npx vitest run tests/unit/indexnow.test.ts tests/unit/proxy-error-path.test.ts tests/unit/twin-headers.test.ts
- check: cd /home/user/dev/wt/ys-indexing/web && npx vitest run tests/unit --reporter=dot
- check: grep -q "^INDEXNOW_KEY=$" /home/user/dev/wt/ys-indexing/web/.env.example

## Step 4: URL Inspection client, report mail and the one-off sitemap script [G2] [G3] [G4]
executor: auto
files: web/src/lib/seo/gsc.ts (new), web/src/lib/seo/index-report.ts (new), web/scripts/gsc-submit-sitemap.mjs (new), web/.env.example, web/tests/unit/gsc.test.ts (new)
Produces: GSC_READONLY_SCOPE constant; inspectUrls(urls, token, siteUrl, {concurrency 4, timeout 20 s, budget 250 s}) returning per URL either {verdict, coverageState, lastCrawlTime} or {error: fixed code}, plus the URLs left uninspected when the budget ran out; splitReport(results, published, now) giving notIndexed (verdict not PASS, live 2+ days), errors and uninspected, never mixing errors into notIndexed; indexReportEmail(report) in the shared Hebrew mail layout with one Search Console inspect link per not-indexed page and one line counting errors and uninspected pages (no API error text); the one-off .mjs script that loads the key through google-auth-library from GOOGLE_APPLICATION_CREDENTIALS, prints the sitemap's current status, submits SITE_URL/sitemap.xml with the webmasters scope, and prints only status codes; GSC_SITE_URL in .env.example with its comment. Tests pin the grace period, error separation, the budget with a slow mock, and that a sentinel token never appears in results or the mail.
- check: cd /home/user/dev/wt/ys-indexing/web && npx vitest run tests/unit/gsc.test.ts
- check: cd /home/user/dev/wt/ys-indexing/web && npx vitest run tests/unit --reporter=dot
- check: test -z "$(grep -rln 'auth/webmasters"' /home/user/dev/wt/ys-indexing/web/src)"
- check: grep -q "auth/webmasters.readonly" /home/user/dev/wt/ys-indexing/web/src/lib/seo/gsc.ts

## Step 5: The daily cron route [G1] [G2] [G3] [G5]
executor: auto
files: web/src/app/api/cron/indexing/route.ts (new), web/tests/unit/indexing-cron.test.ts (new)
Produces: GET /api/cron/indexing/, force-dynamic, maxDuration 300, CRON_SECRET as in the digest route; 503 unless SITE_URL is set and https, GSC_SITE_URL is set and a Google token for GSC_READONLY_SCOPE can be had; IndexNow runs when INDEXNOW_KEY is set and its failure never stops the inspection; inspects siteUrl() plus every publicRoutes() path; sends the report through sendMail only when notIndexed is not empty or errors exceed half the URLs; logs and answers one JSON summary {inspected, notIndexed, errors, uninspected, indexnow, mailed} with counts and status codes only; 502 when a needed mail was not sent or errors exceed half the URLs. Tests: 401, 503 for each missing setting, the empty report sends no mail, a failed needed mail gives 502, IndexNow 429 still inspects, and a sentinel key and token appear in no response or mail.
- check: cd /home/user/dev/wt/ys-indexing/web && npx vitest run tests/unit/indexing-cron.test.ts
- check: cd /home/user/dev/wt/ys-indexing/web && npx vitest run tests/unit --reporter=dot
- check: test -z "$(grep -rln 'auth/webmasters"' /home/user/dev/wt/ys-indexing/web/src)"

## Step 6: Schedule, tracing, env and docs [G5]
executor: auto
files: web/vercel.json, web/next.config.ts, web/tests/unit/next-config.test.ts, docs/setup/keys.md, docs/setup/search-console.md
Produces: cron {path "/api/cron/indexing/", schedule "0 6 * * *"}; an outputFileTracingIncludes entry "/api/cron/indexing" with ./content/items/**, ./content/tags.json and ./content/how-i-work/**, pinned in next-config.test.ts; keys.md rows for INDEXNOW_KEY and GSC_SITE_URL and a note that the GA4 service account is reused; a search-console.md section: enable the Search Console API in the service account's Cloud project, add its client_email as a Full user, set the two env values, run the one-off sitemap script once, and what the daily email means.
- check: test "$(node -e 'const c=require("/home/user/dev/wt/ys-indexing/web/vercel.json").crons;console.log(c.some(x=>x.path==="/api/cron/indexing/"&&x.schedule==="0 6 * * *"))')" = true
- check: cd /home/user/dev/wt/ys-indexing/web && npx vitest run tests/unit/next-config.test.ts tests/unit/env-example.test.ts
- check: cd /home/user/dev/wt/ys-indexing/web && npm test
- check: cd /home/user/dev/wt/ys-indexing/web && npm run build

## Step 7: Live check after deploy [G1] [G2] [G3] [G4] [G5]
executor: lead
files: none
Produces: one real run against production, read back from the live site and the Vercel logs (the cron secret is never handled by the lead).
- check: test "$(curl -s -o /dev/null -w %{http_code} https://yotamfromm.dev/api/cron/indexing/)" = 401
- check: test "$(curl -s https://yotamfromm.dev/$(cat /home/user/.config/yotam-site/indexnow-key.txt).txt)" = "$(cat /home/user/.config/yotam-site/indexnow-key.txt)"
- check: test "$(curl -s -o /dev/null -w %{http_code} https://yotamfromm.dev/developer/blog/deterministic-gates.txt)" = 200
- check: manual Yotam presses Run on the indexing cron in Vercel; the lead reads the logged summary with vercel logs: status 200, inspected equal to the sitemap URL count, errors 0, indexnow 200 or 202, and the mail arrived when notIndexed is above 0
- check: manual the one-off sitemap script prints a 200 or 204, and Search Console lists the sitemap as submitted

## Publish
- Push feat/indexing-status, open a PR, merge to main once Steps 2-6 checks and the review pass (Yotam Q5: B, merge and deploy without asking again); Vercel deploys main.
- The lead generates the IndexNow key (public by design) into /home/user/.config/yotam-site/indexnow-key.txt and sets INDEXNOW_KEY and GSC_SITE_URL=sc-domain:yotamfromm.dev on Vercel production with vercel env add, then redeploys.
- Yotam, on the Mac: enables the Search Console API in the service account's Cloud project, adds its client_email as a Full user on the yotamfromm.dev property, runs the one-off sitemap script once with GOOGLE_APPLICATION_CREDENTIALS pointing at the key file, and presses Run on the cron once.
