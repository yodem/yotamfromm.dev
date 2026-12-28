# Keys and accounts: the index

Every value below is yours to type. Agents never see, write or paste a key, token, service-account JSON or
password. The code reads each one from an environment variable and runs on a stub, or answers "not configured",
when it is unset. The full list of names lives in `web/.env.example`. A unit test, `web/tests/unit/env-example.test.ts`,
fails when the code reads a name that is not listed there.

Click-paths are as of 2026-10. Vendors rename menus. If a label differs, search that settings page for the named item.

## Where each value goes

| Variable | What it is | Where you get it | Guide |
|---|---|---|---|
| `SITE_URL` | public origin, no trailing slash | your domain | [vercel.md](vercel.md) |
| `AUTH_SECRET` | random session secret | you generate it | [vercel.md](vercel.md) |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | GitHub OAuth app | GitHub Developer settings | [github-oauth.md](github-oauth.md) |
| `ADMIN_GITHUB_ID` | your numeric GitHub user id | GitHub API | [github-oauth.md](github-oauth.md) |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | optional Google sign-in for comments | Google Cloud console | [github-oauth.md](github-oauth.md) |
| `DATABASE_URL` | Neon Postgres, pooled | Neon console | [neon.md](neon.md) |
| `RESEND_API_KEY` | Resend API key | Resend dashboard | [resend.md](resend.md) |
| `MAIL_FROM` | sender on your verified domain | you choose it | [resend.md](resend.md) |
| `OWNER_EMAIL` | your address, the only test-mode recipient | you | [resend.md](resend.md) |
| `NEWSLETTER_LIVE` | `1` only after you approve going live | you | [resend.md](resend.md) |
| `RESEND_SEGMENT_ID` | Resend segment (audience) id | Resend dashboard | [resend.md](resend.md) |
| `NEWSLETTER_SECRET` | optional, signs unsubscribe links | you generate it | [resend.md](resend.md) |
| `CRON_SECRET` | Bearer token for the weekly digest cron | you generate it | [vercel.md](vercel.md) |
| `NEXT_PUBLIC_GA_ID` | GA4 measurement id `G-…` | GA4 admin | [ga4.md](ga4.md) |
| `GA4_PROPERTY_ID` | numeric GA4 property id | GA4 admin | [ga4.md](ga4.md) |
| `GOOGLE_APPLICATION_CREDENTIALS` | path to the read-only service-account JSON | Google Cloud console | [ga4.md](ga4.md) |
| `GA4_SA_KEY_B64` | base64 of the read-only service-account JSON (Vercel, production) | Google Cloud console | [ga4.md](ga4.md) |
| `INDEXNOW_KEY` | public IndexNow key (8-128 letters, digits, dashes); not a secret, served at `/<key>.txt` | value in `~/.config/yotam-site/indexnow-key.txt` | [search-console.md](search-console.md) |
| `GSC_SITE_URL` | Search Console property for the daily index report: `sc-domain:yotamfromm.dev` | you | [search-console.md](search-console.md) |
| `PIPELINE_WEBHOOK_SECRET` | shared secret between the site and the dev-server job | you generate it | [dev-server.md](dev-server.md) |
| `PIPELINE_TRIGGER_URL` | not used, leave unset: the "run now" listener was removed | nowhere | [dev-server.md](dev-server.md) |
| `PIPELINE_NOTIFY_TO` | pipeline mail recipient (use `OWNER_EMAIL`'s address) | you | [dev-server.md](dev-server.md) |
| `EXA_API_KEY` | optional web search for research | Exa dashboard | [dev-server.md](dev-server.md) |
| `GEMINI_API_KEY` | optional, off until you set a budget | Google AI Studio | [dev-server.md](dev-server.md) |

The indexing cron reuses the GA4 service account (`GA4_SA_KEY_B64`); it needs no new credential.

The other names in `.env.example` are switches and paths with safe defaults. You set none of them for production.

## Rules

- Generate secrets with a pipe, so the value never reaches your screen, shell history or a file. For example:
  `openssl rand -base64 32 | vercel env add AUTH_SECRET production`.
- Type a value you were given, such as an API key, at the interactive prompt of `vercel env add NAME production`.
  Never put it on the command line.
- Never commit `.env`, `.env.local` or a service-account JSON. `.env.example` holds names only, and its test
  rejects any line with a value.
- Rotate: create the new key at the vendor, run `vercel env rm NAME production` and then `vercel env add NAME production`,
  redeploy, and only then revoke the old key.
