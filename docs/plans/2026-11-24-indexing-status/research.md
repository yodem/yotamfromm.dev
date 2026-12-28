# Research: IndexNow + Search Console URL Inspection (2026-11-24)

Tags: [OFFICIAL] vendor docs, [SECONDARY] blogs/news, [UNVERIFIED] not confirmed by a fetched source.
Tool note: Firecrawl and Tavily were over quota; fetched via WebFetch/WebSearch (summarised page text, so quotes are paraphrase-level).

## 1. IndexNow
- [OFFICIAL] Single URL: `GET https://<searchengine>/indexnow?url=<url-escaped, RFC 3986>&key=<key>` (https://www.indexnow.org/documentation)
- [OFFICIAL] Bulk: `POST /indexnow`, `Content-Type: application/json; charset=utf-8`, body fields `host`, `key`, optional `keyLocation`, `urlList`; up to 10,000 URLs per post; http and https may be mixed. (same URL)
- [OFFICIAL] Global endpoint `https://api.indexnow.org/indexnow` accepts GET and bulk POST; a submission to any participating endpoint is shared with all IndexNow engines; each engine decides independently whether to index. (https://www.indexnow.org/faq)
- [OFFICIAL] Key: 8-128 chars, charset a-z A-Z 0-9 and dash. Key file: UTF-8 text file `{key}.txt` at site root (recommended), content = the key. Or host elsewhere on the same host and pass `keyLocation`; a key file only covers URLs at or below its own path. (https://www.indexnow.org/documentation; the doc text says "hexadecimal" but lists the wider charset)
- [OFFICIAL] Responses: 200 OK; 202 received, key validation pending; 400 invalid format; 403 key not valid; 422 URLs not on host or key mismatch; 429 too many requests. (https://www.indexnow.org/documentation)
- [OFFICIAL] Rate limits: not public; each engine sets per-site daily thresholds; on 429 pause and honour Retry-After; do not resubmit the same URL many times a day, wait at least 5 min for frequently changing pages; do not submit unchanged URLs; no indexing guarantee. (https://www.indexnow.org/faq)
- [OFFICIAL] Participants listed in https://www.indexnow.org/searchengines.json: Bing, Yandex, Seznam, Naver, Yep, Internet Archive, Amazonbot. The FAQ lists global endpoint, Amazon, Bing, Naver, Seznam, Yandex, Yep. Google is in neither list.
- [SECONDARY] Google does not support IndexNow as of mid-2026 (tested since 2021, not adopted; no 2026 announcement of joining found): https://www.seroundtable.com/google-indexnow-32396.html , https://en.wikipedia.org/wiki/IndexNow , https://specification.website/spec/seo/indexnow/
- Bing Webmaster IndexNow page (bing.com/indexnow/getstarted) could not be fetched; not cited.

## 2. URL Inspection API
- [OFFICIAL] `POST https://searchconsole.googleapis.com/v1/urlInspection/index:inspect`; body `inspectionUrl` (required, must be under the property), `siteUrl` (required; URL-prefix needs trailing `/`, e.g. `https://www.example.com/`; Domain property `sc-domain:example.com`), optional `languageCode`. Scope: `https://www.googleapis.com/auth/webmasters` or `.../webmasters.readonly` (readonly suffices). (https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect)
- [OFFICIAL] Quota: per site 2,000/day and 600/min; per project 10,000,000/day and 15,000/min. (https://developers.google.com/webmaster-tools/limits)
- [OFFICIAL] indexStatusResult fields (https://developers.google.com/webmaster-tools/v1/urlInspection.index/UrlInspectionResult):
  - `verdict`: PASS | PARTIAL (unused) | FAIL | NEUTRAL | UNSPECIFIED
  - `coverageState`: free-text string (e.g. "Submitted and indexed", "Discovered - currently not indexed" are the usual UI strings; exact values not enumerated in docs)
  - `robotsTxtState`: ALLOWED | DISALLOWED
  - `indexingState`: INDEXING_ALLOWED | BLOCKED_BY_META_TAG | BLOCKED_BY_HTTP_HEADER | BLOCKED_BY_ROBOTS_TXT (unused)
  - `lastCrawlTime`: RFC3339 UTC; absent if never crawled successfully
  - `pageFetchState`: SUCCESSFUL, SOFT_404, BLOCKED_ROBOTS_TXT, NOT_FOUND, ACCESS_DENIED, SERVER_ERROR, REDIRECT_ERROR, ACCESS_FORBIDDEN, BLOCKED_4XX, INTERNAL_CRAWL_ERROR, INVALID_URL
  - `googleCanonical`: absent if page not indexed; `userCanonical`: absent if none declared; `crawledAs`: DESKTOP | MOBILE; also `sitemap[]`, `referringUrls[]`
- [OFFICIAL] Owners add users at Settings > Users and permissions > Add user (Google account email; groups not allowed); levels Owner / Full / Restricted / Associate. (https://support.google.com/webmasters/answer/7687615)
- [OFFICIAL, partial] Indexing API prereqs say service account is added as delegated owner using its `client_email`: https://developers.google.com/search/apis/indexing-api/v3/prereqs
- [UNVERIFIED] That a service account added as Full or Restricted user (not owner) can call URL Inspection, and that a Domain property accepts it: no fetched source states it. `siteUrl` docs explicitly allow `sc-domain:`, so Domain property is valid for the API itself. Test first; fall back to Owner (delegated).
- [OFFICIAL] The API is read-only inspection of the Google index; it does not request indexing.

## 3. Indexing API and sitemap ping
- [OFFICIAL] Confirmed: Indexing API supports only `JobPosting` pages and livestream `BroadcastEvent` embedded in `VideoObject`; spam detection; multi-account quota abuse can revoke access. (https://developers.google.com/search/apis/indexing-api/v3/quickstart ; https://developers.google.com/search/apis/indexing-api)
- No public API for "Request indexing" on ordinary pages was found in any official doc (absence of evidence; the Request Indexing button is UI-only in Search Console). Confirmed in practice, not by an explicit Google statement.
- [OFFICIAL] Sitemap ping deprecated: announced 2023-06-26, stopped after about 6 months; pings now return 404; use robots.txt `Sitemap:` or Search Console. (https://developers.google.com/search/blog/2023/06/sitemaps-lastmod-ping)

## 4. Chrome Android "Listen to this page"
- [OFFICIAL] "Not available yet on all websites"; if the menu item is missing "the page isn't available for playback". No criteria published. Requires "Make searches and browsing better" on. Standard playback supports 25 languages incl. Hebrew and English; AI playback is English only with Chrome language English. (https://support.google.com/chrome/answer/14768725)
- [OFFICIAL, adjacent] Chromium Reader Mode docs: distillable = http/https, contains an article, DOM Distiller likely to extract the core content. Not confirmed to be the Read Aloud gate. (https://chromium.googlesource.com/chromium/src/+/4b55a94de2b88d079652b5bc369868ccea532957/docs/accessibility/browser/reader_mode.md)
- [SECONDARY] Works best on text-heavy pages; option appears only after full load. (https://9to5google.com/2024/06/16/chrome-listen-tts-android/)
- [UNVERIFIED / speculation] That eligibility depends on the page being indexed, article classification (schema.org Article/og:type), or a Google-Read-Aloud fetch: no authoritative source found. Plausible ruled-in/out checks: language attr (`lang`), `<article>` markup, enough body text, client-rendered content, og:type=article, JSON-LD Article.

## 5. Sitemaps API
- [OFFICIAL] `PUT https://www.googleapis.com/webmasters/v3/sites/{siteUrl}/sitemaps/{feedpath}`, no body, empty response; scope `https://www.googleapis.com/auth/webmasters` (write scope; readonly not enough); siteUrl may be URL-prefix or `sc-domain:`. (https://developers.google.com/webmaster-tools/v1/sitemaps/submit)
- Service account use is the same access question as section 2; write scope likely needs Full user or Owner [UNVERIFIED].
- Resubmitting an unchanged sitemap does not force crawling; Google says accurate `lastmod` is what matters [general knowledge, not fetched].

## Implications for the plan
- IndexNow helps Bing/Yandex/Naver/Seznam/Yep/Amazon only; it will NOT fix Googlebot not fetching posts or the Chrome feature. Keep it small: key file in `public/{key}.txt`, POST to api.indexnow.org on publish/update only (skip unchanged), treat 200/202 as OK, log 429.
- Daily inspection job: 2,000/day per site is ample for a blog; use `sc-domain:yotamfromm.dev` if a Domain property exists, else prefix with trailing `/`. Flag a post when `verdict != PASS` or `coverageState` not an indexed state; record `lastCrawlTime`, `pageFetchState`, `robotsTxtState`, `indexingState`, `googleCanonical` vs expected URL (canonical mismatch is a useful signal). Use `webmasters.readonly`.
- Service account: needs creating, enabling Search Console API, adding its email as user (try Restricted/Full; Owner as fallback). Key must be stored as a Vercel env secret, not committed. One-time manual step by Yotam.
- There is no API to force Google indexing; remediation is manual Request Indexing in the UI, sitemap with correct `lastmod`, internal links, and checking the posts are not blocked (robots, noindex, 4xx for Googlebot, Vercel bot protection/WAF, redirects/canonical).
- Optional: resubmit sitemap via sitemaps.submit (needs write scope, so a separate credential scope from the read-only job); low value, make it opt-in.
- Listen-to-this-page: no documented cause; treat as a diagnosis task comparing a working page vs a post (lang, article markup, rendered text in initial HTML, JSON-LD, og:type). Do not promise the indexing work will fix it.
