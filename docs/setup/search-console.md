# Search Console and crawlers

Click-paths are as of 2026-10. Needs the real domain (`SITE_URL`); do it after the first production deploy.

## 1. Verify and submit
State as of 2026-10-28:
1. **Domain** property `yotamfromm.dev`, verified by a DNS TXT record in Vercel DNS. Keep the record; removing it
   un-verifies the property:
   `! vercel dns add yotamfromm.dev '' TXT 'google-site-verification=…'` (the token comes from the Search Console
   verify dialog; never commit it).
2. Sitemap `https://yotamfromm.dev/sitemap.xml` submitted 2026-10-28. A Domain property needs the full URL, not
   `sitemap.xml`. The sitemap lists published pages only, with `lastmod` from the content's own dates and the cover
   images. "Couldn't fetch" right after adding a property is normal; check the file itself with
   `curl -A Googlebot -I https://yotamfromm.dev/sitemap.xml` and retry later.
3. Linked to GA4 (property <property number>, web stream). Search Console reports appear in GA4 after about 48 h.
4. Check **Pages** after a few days: every public URL indexed, none of `/admin`, `/api`.
5. Do the same in Bing Webmaster Tools (import from Search Console).
6. Run a post and the About page through the **Rich Results Test** (search.google.com/test/rich-results). Part of
   the deploy checklist.

## 2. Generative AI
Google's AI features use the normal Search index: there is no separate submission. Watch **Performance → Search results**
for AI-feature impressions where the report offers them. GA4 shows other assistants: see [ga4.md](ga4.md).

## 3. Crawler policy (`AI_TRAINING`)
`robots.txt` always allows the search and user-action bots: Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User,
PerplexityBot, Perplexity-User, Claude-SearchBot, Claude-User. The **training** bots (GPTBot, ClaudeBot,
Google-Extended, CCBot, Applebot-Extended) follow one flag:
- `AI_TRAINING` unset or anything else: **allowed** (the default).
- `AI_TRAINING=0` (or `false`, `off`, `no`): training bots are disallowed; search bots stay allowed.

**Decision for Yotam:** allow or block training. The flag is read at build time; redeploy after changing it.

## 4. After deploy
- Open `/robots.txt` live and read it; the sitemap line must show the real domain.
- Make sure the CDN or Vercel firewall (bot protection, "block AI bots" toggles) is not blocking those bots.
- `/llms.txt` is announced in the `Link: …; rel="describedby"` header on every page (with the page's `.md` twin as
  `rel="alternate"; type="text/markdown"`). Google does not use it; agents may.
- Re-check the bot names against the vendors' robots docs now and then (OpenAI, Anthropic, Perplexity publish them).

## 5. Daily index report (cron)
`/api/cron/indexing/` runs every day at 06:00 UTC (`vercel.json`). It pings IndexNow for posts published or updated in
the last two days, then asks Search Console (URL Inspection) about every public URL and logs the pages Google has not
indexed.

One-time setup:
1. In the Google Cloud project of the GA4 service account, enable the **Google Search Console API**.
2. In Search Console, open **Settings → Users and permissions** for the `sc-domain:yotamfromm.dev` property and add the
   service account's `client_email` as a **Full** user.
3. Set `INDEXNOW_KEY` (the public key; value in `~/.config/yotam-site/indexnow-key.txt`) and
   `GSC_SITE_URL=sc-domain:yotamfromm.dev` on Vercel production, then redeploy. The service account itself is the
   existing `GA4_SA_KEY_B64`.
4. Submit the sitemap once, from a machine that has the key file:
   `GOOGLE_APPLICATION_CREDENTIALS=<key file> SITE_URL=https://yotamfromm.dev GSC_SITE_URL=sc-domain:yotamfromm.dev node web/scripts/gsc-submit-sitemap.mjs`

Where to read the results: Vercel project, Logs, filter on `/api/cron/indexing`, and find the `indexing-cron:` line.
It is one JSON object: `inspected`, `notIndexed` (pages live two or more days that Google has not indexed),
`notIndexedUrls` (those URLs, at most 100), `errors` (inspections that failed), `uninspected` (not reached in the
time budget) and `indexnow` (the ping status). Nothing is emailed; the job runs on its own and answers 502 only when
more than half of the inspections failed. IndexNow reaches Bing, Yandex and others, **not Google**: Google learns of
new pages from the sitemap and its own crawl, so `notIndexedUrls` is how you see whether that worked.
