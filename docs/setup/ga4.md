# GA4 (analytics)

There are two separate pieces:
- **Collection:** `NEXT_PUBLIC_GA_ID`, the measurement id `G-…`. The tag loads only after the visitor accepts the
  consent banner. Without the id, nothing loads.
- **Reading, for the admin analytics screen:** `GA4_PROPERTY_ID` (numeric) and a read-only service-account key, given
  either as `GA4_SA_KEY_B64` (base64 of the JSON, for Vercel) or as `GOOGLE_APPLICATION_CREDENTIALS` (a path to the
  JSON, for the dev server). `GA4_SA_KEY_B64` wins when both are set. Without a property id and a key, the screen
  shows stub numbers.

Click-paths are as of 2026-10.

## 1. Property and web stream (you create them)

1. Go to analytics.google.com, then **Admin** (the gear) → **Create → Property**. Time zone: Israel. Currency: ILS.
2. **Data collection and modification → Data streams → Add stream → Web**. Enter the URL from `SITE_URL`.
   Turn off **Enhanced measurement** items you do not want.
3. Open the stream and copy the **Measurement ID** (`G-…`).
4. `! vercel env add NEXT_PUBLIC_GA_ID -e production,preview --value G-… --no-sensitive --yes --project yotam-site`, then redeploy: `! vercel --prod`.
   It goes on preview too, so you can check collection on a PR preview.
   The id is inlined at build time, so it takes effect only after a new build.
5. **Admin → Property details** (or **Property settings**): copy the numeric **Property ID**.
   `! vercel env add GA4_PROPERTY_ID -e production --value <id> --no-sensitive --yes --project yotam-site`
   Production only: preview deployments have no auth or database, so the admin screen is not reachable there.

## 2. Read-only service account for the Data API

1. Go to console.cloud.google.com, then create or pick a project: **APIs & Services → Library → Google Analytics Data API → Enable**.
2. **IAM & Admin → Service Accounts → Create service account**. Name it, e.g. `ga4-reader`. Grant **no** project roles.
3. Open the account, then **Keys → Add key → Create new key → JSON**. The file downloads to your machine. Keep it out
   of every repo folder.
4. Back in GA4: **Admin → Property access management → + → Add users**. Enter the service account's email and pick
   the role **Viewer**, which is read-only.

## 3. Where the key lives

Two forms, one key file. google-auth-library reads the file at `GOOGLE_APPLICATION_CREDENTIALS` itself, and
`GA4_SA_KEY_B64` carries the same JSON as base64 for hosts with no file. The site code never logs either.

- **Dev server:** copy the file over and lock it down, then point the env file ([dev-server.md](dev-server.md)) at it:
  `! scp ~/Downloads/<key>.json user@dev-server:~/.config/yotam-site/ga4-reader.json && ssh user@dev-server 'chmod 600 ~/.config/yotam-site/ga4-reader.json'`
  Then add `GOOGLE_APPLICATION_CREDENTIALS=$HOME/.config/yotam-site/ga4-reader.json` to the env file.
- **Vercel:** store the whole JSON as one sensitive variable, on production only (a key on preview only adds exposure), then redeploy:
  `! base64 -i ~/Downloads/<key>.json | tr -d '\n' | vercel env add GA4_SA_KEY_B64 -e production --sensitive --yes --project yotam-site`
  `! vercel --prod`

## 4. Smoke test the key

Run it from the repo root, before you delete the download. It makes one 7-day report call and prints one line, never the key or the data:
`! GA4_PROPERTY_ID=<id> GOOGLE_APPLICATION_CREDENTIALS=~/Downloads/<key>.json node web/scripts/ga4-smoke.mjs`

| Output | Cause |
|---|---|
| `status=200 rows=<n>` | works (`rows=0` on a new property is normal) |
| `status=403` | the service account is not a **Viewer** on the property, or the Data API is not enabled |
| `status=400` or `404` | wrong property id (use the numeric Property ID, not `G-…`) |
| `token failed` | bad key: wrong file, malformed JSON, or the key was deleted |

Then delete the downloaded copy: `! rm ~/Downloads/<key>.json`.

## Rotate

1. Cloud console → the service account → **Keys** → add a new key and download it.
2. Smoke test it (step 4).
3. Sensitive variables cannot be edited, so remove and add again:
   `! vercel env rm GA4_SA_KEY_B64 -e production --yes --project yotam-site`, then the `base64 ... | vercel env add` line from step 3.
4. Redeploy: `! vercel --prod`.
5. **Delete the old key in the Cloud console.** That is what revokes it.

## Turn off

`! vercel env rm GA4_SA_KEY_B64 -e production --yes --project yotam-site`, then redeploy. The screen falls back to `off`.

## Measurement plan (2026-10-28)

Property <property number>, stream "yotamfromm.dev web", measurement id `G-Q5HPDE8KN4`.

### Events the code sends

| Event | When | Params | Key event |
|---|---|---|---|
| `article_progress` | 25, 50 and 75 percent of the article body, once each | `percent` | no |
| `article_complete` | once, only after 75 was sent, with the end of the body in view, the tab visible and at least 15 s on the page | none | yes |
| `newsletter_request` | newsletter form accepted by the server (a request, not a confirmed signup) | `method: newsletter` | yes |
| `generate_lead` | contact form succeeded | `form: contact` | yes |
| `comment_submit` | comment submitted successfully | none | yes |
| `share`, `file_download` | from the export panel | the export panel's own params | no |
| `rss_click` | RSS link clicked | `feed`: the feed path | no |
| `agent_action` | any agent action, from the corner avatar menu, the contents block or the export panel (the click, not the result) | `action`: copy_page, view_md, open_llms, copy_llms_link, open_claude, open_chatgpt, download_docx, download_md, download_pdf, copy_agent_line, close_menu; `source`: avatar, contents_block, export_panel | no |
| `agent_menu` | an agents menu opened or closed from its toggle | `action`: open, close; `source` | no |
| `agent_tip` | the reminder bubble beside the corner avatar | `action`: shown, close, turn_off, open_menu | no |
| `ui_click` | any other click on a link or a button | `click_type`: internal_link, external_link, download, mailto, button; `click_target`: a `data-ga-label`, else the path or host, else a button's aria-label or short text; `click_section`: header, nav, main, aside, footer, other | no |
| `scroll_depth` | 25, 50, 75 and 100 percent of the whole page, once each per page view (pages that barely scroll send none) | `percent` | no |

Success-only events (`newsletter_request`, `generate_lead`, `comment_submit`) never fire on a failed submit.
`newsletter_request` fires on every form submit that the route accepts, including a repeat from an already-subscribed address. The route answers the same `202` for new, existing and capped addresses (so addresses cannot be enumerated); signup subscribes at once and sends a welcome email. Do not read it as a count of new subscribers.
Progress is measured over the article body, not the whole page; `scroll_depth` is the whole page, on every page.
`ui_click` and the agent events come from one delegated click listener (`lib/analytics/click-map.ts`, wired in
`AnalyticsClient`). It sends nothing for clicks inside forms, the comments, an element with `data-ga-no-click`, or any
`/admin` page, and never uses a link's text as a label. An element reports as an agent action by carrying
`data-ga-agent="<action>"` inside a `data-ga-source="<surface>"` container; a menu toggle carries `data-ga-menu`.

Every custom event also carries `content_mode`, `content_type`, `series` (if any) and `content_language`, read from
the page's `data-ga-*` attributes at send time. Pages without them fall back to the mode from the path, or
`site` / `page`.

Behaviour:
- Drafts (`data-ga-skip`) send none of the custom events above. GA4's automatic page views still fire on draft previews; those are admin visits, so the internal-traffic filter covers them once active.
- Nothing is sent before consent. The gate is in memory, so it holds in private windows and after withdrawal.
- **No manual `page_view`.** GA4's "page changes based on browser history events" setting counts App Router
  navigations; a manual one would double-count.
- Page-view reports use the page path. Mode and series live on the custom events.
- Internal traffic: opening any admin page (after sign-in) marks that browser. `?ga_internal=0` on any URL clears it.

### In GA4 (configured 2026-10-28)

- **Event data retention:** 14 months.
- **Search Console link:** Domain property `yotamfromm.dev`, linked to the web stream (see [search-console.md](search-console.md)).
- **Custom dimensions** (5, event-scoped):

  | Dimension | Parameter |
  |---|---|
  | Content mode | `content_mode` |
  | Content type | `content_type` |
  | Series | `series` |
  | Content language | `content_language` |
  | Read progress | `percent` |

  **To register for the agent and click events (2026-10-29, after the first deploy that sends them):** `action`,
  `source`, `click_type`, `click_target`, `click_section` (Admin → Custom definitions → Create custom dimension, scope
  Event, one per parameter; `percent` already exists and also serves `scroll_depth`). Parameters not registered still
  arrive as events, but reports cannot break them down until they are. They take up to a day to appear.

- **Data filters**, both in **Testing**:
  - "Internal Traffic" (`traffic_type` internal).
  - "Only yotamfromm dev host": Web hostname, Include only, ends with `yotamfromm.dev`.

  Activate both after a few days of data, and the internal one only after Yotam has opened `/admin` on each device.
  GA4 warns that activation is irreversible.

### After deploy

- In **Admin → Events**, mark these as key events once each one has arrived: `newsletter_request`, `generate_lead`,
  `comment_submit`, `article_complete`.
- Never fire them synthetically: no fake signups or messages.

## AI-assistant channel (r7 O10)

Visits from AI assistants land in "Referral" by default. The custom channel group **Default + AI assistants**
(**Admin → Data display → Channel groups**, not set as primary) is a copy of the defaults plus an **AI assistants**
channel placed directly above **Referral**. Rules are evaluated top to bottom and the first match wins, so a visit
from an assistant is taken before Referral can claim it.

- Condition: **Source** matches regex
  `(.*\.)?(chatgpt\.com|chat\.openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com|copilot\.com|edgeservices\.bing\.com|chat\.deepseek\.com|deepseek\.com|grok\.com|meta\.ai|chat\.mistral\.ai|poe\.com|you\.com|phind\.com|notebooklm\.google\.com)`
- GA4's built-in "AI Assistant" channel (medium `ai-assistant`) is already in the copied list.
- The channel is not retroactive; it fills from the day it was created.

The admin analytics screen shows the same referrers from the site's own logging (no IPs), next to the agent fetches.
