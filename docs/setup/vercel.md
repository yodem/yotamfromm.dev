# Vercel

The site deploys from `web/`. Vercel Cron calls `/api/cron/digest/` weekly (`web/vercel.json`). Only you link,
deploy or change project settings. Click-paths are as of 2026-10.

## 1. Create and link the project

1. Go to vercel.com, then **Add New… → Project**, and import the private repo.
2. Set **Root Directory** to `web`. The framework preset is Next.js. Keep the default build command.
3. Locally, link the checkout once:
   `! cd ~/dev/<repo>/web && vercel link`

## 2. Environment variables

Each command asks for the value at a prompt. Add `preview` as well, by running the command again with `preview`,
only where a preview deployment needs the variable.

| Variable | Command |
|---|---|
| `SITE_URL` | `vercel env add SITE_URL production` (for example your domain, with no trailing slash) |
| `AUTH_SECRET` | `openssl rand -base64 32 \| vercel env add AUTH_SECRET production` |
| `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` | `vercel env add AUTH_GITHUB_ID production`, then the same for `AUTH_GITHUB_SECRET` ([github-oauth.md](github-oauth.md)) |
| `ADMIN_GITHUB_ID` | `vercel env add ADMIN_GITHUB_ID production` |
| `DATABASE_URL` | `vercel env add DATABASE_URL production` ([neon.md](neon.md)), or let the Neon integration set it |
| `RESEND_API_KEY`, `MAIL_FROM`, `OWNER_EMAIL` | see [resend.md](resend.md) |
| `CRON_SECRET` | `openssl rand -hex 32 \| vercel env add CRON_SECRET production` |
| `NEXT_PUBLIC_GA_ID`, `GA4_PROPERTY_ID`, `GA4_SA_KEY_B64` | see [ga4.md](ga4.md) |
| `CONTENT_GITHUB_TOKEN`, `CONTENT_GITHUB_REPO` | see [publishing.md](publishing.md) (live editing from the admin) |
| `PIPELINE_WEBHOOK_SECRET`, `PIPELINE_NOTIFY_TO` | see [dev-server.md](dev-server.md) |

Never set `E2E_STUB` or `PREVIEW_DRAFTS` on Vercel. The code ignores both when `VERCEL` is set, but keep them off
anyway. Do not set `NEWSLETTER_LIVE` until you approve going live ([resend.md](resend.md)).

Check the names without printing any value:
`! vercel env ls production`

## 3. Cron

`CRON_SECRET` must exist before the first scheduled run. Without it, `/api/cron/digest/` refuses to run. Vercel
sends it as `Authorization: Bearer …` on its own. To see the schedule: Project → **Settings → Cron Jobs**.

## 4. Domain

Project → **Settings → Domains → Add**. Enter the domain and add the DNS records Vercel shows at your registrar.
Then update `SITE_URL` to match (`vercel env rm SITE_URL production`, then `vercel env add SITE_URL production`).

## 5. Redeploy after any change

Environment changes apply only to new deployments. `NEXT_PUBLIC_GA_ID` is inlined at build time.
`! vercel --prod` (or **Deployments → … → Redeploy** on the latest one)
