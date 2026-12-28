# Publishing from the admin (live editing)

Saving in the admin at `/admin` on the live site becomes **one commit** on `main` of the site repo. Vercel is connected
to the repo, so it redeploys on that commit and the change is live in about 1-2 minutes. Click-paths are as of 2026-10.

## How it works

1. You save, publish, upload an image or run a bulk action in the admin.
2. The server collects every file that action changes (the item, its cover, extra fields, a whole bulk batch) and
   sends them to GitHub as a single commit, `content(admin): <action> <mode>/<slug>`.
3. Vercel builds that commit. The admin shows "Live in about 2 minutes" with a link to the commit.
4. If the build fails, Vercel keeps serving the last good deployment. The build checks message keys and design tokens
   (`prebuild`), types, and loads every content item through the `ContentItem` schema while prerendering, so a
   malformed content file fails it. Fix or revert the commit on `main`.
   The build does NOT run the public-safety scan (`scripts/safety-patterns.txt`): the admin runs it before every
   save of typed text (items, drafts included, topics, upload names) and before a bulk publish, because the content repo
   is public: a saved draft can be read at once.

The editor turns on in production only when both variables below are set. Without them the live admin stays read-only,
as before.

## What checks a change before it is live

The CI job `gate` is green only when every other job of `ci` succeeded, or never runs on that kind of event. GitHub
does not demand it: the admin commits straight to `main` without a pull request, and the rule on `main` only refuses a
force push and deleting the branch.

| Way it goes live | Before it is live | Afterwards only | Publishing by itself |
|---|---|---|---|
| Merge of a pull request by the factory | CI on the pull request; the factory's merge gate looks at `gate` | `scripts/live-check.sh` | the check before exists |
| Merge or push to `main` by hand | nothing stops it (a red pull request can still be merged) | CI on `main`, `scripts/live-check.sh` | stays off |
| Save in the admin | no CI; only the admin's safety scan, and a failed Vercel build keeps the previous version | CI on `main`, `scripts/live-check.sh` | stays off |
| Promotion by hand (`rollback.sh --to`, `vercel --prod`, the Vercel dashboard) | nothing | `scripts/live-check.sh <commit>` | stays off |

`scripts/live-check.sh [commit]` reads the live pages and the header `x-site-commit` of the home page (the commit Vercel
built), prints what failed and ends in 0 or 1. Without a commit it expects the newest one on `main`. It is red right
after a merge until the deployment is ready, and after a commit that Vercel does not build
(`web/scripts/vercel-ignore.mjs`): give it the live commit then. The header needs Vercel's system environment variables;
without them there is no header and the check says so.

## Environment variables (Vercel only)

| Variable | Value |
|---|---|
| `CONTENT_GITHUB_TOKEN` | a fine-grained personal access token, see below |
| `CONTENT_GITHUB_REPO` | the repo as `owner/name` (this site's repo) |

The store is used only when `VERCEL` is also set (Vercel sets it). On your machine and under the e2e stub both
variables are ignored: edits keep writing files in `web/content/` and `web/public/media/`, and you publish with git.
The token never reaches the browser and is never written to a response or a log.

Set them yourself (Claude does not handle credentials):

```
! cd ~/dev/yotam-site/web && vercel env add CONTENT_GITHUB_REPO production
! cd ~/dev/yotam-site/web && vercel env add CONTENT_GITHUB_TOKEN production
```

## Create the token

1. GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. **Resource owner**: your account. **Repository access**: *Only select repositories*, and pick the site repo.
3. **Repository permissions**: **Contents: Read and write**. Leave everything else at *No access* (Metadata read is added automatically).
4. **Expiration**: 90 days or less. Put the expiry date in your calendar.
5. Generate, then paste it at the `vercel env add` prompt. Do not paste it anywhere else.

## Rotate

Before the expiry (or at once if it may have leaked): generate a new token the same way, then
`vercel env rm CONTENT_GITHUB_TOKEN production`, `vercel env add CONTENT_GITHUB_TOKEN production`, and
`vercel --prod` (or push any commit) so the new value is used. Delete the old token on GitHub.

## Conflicts

If `main` moved while you were saving (a push from your machine, or another save), the server retries once on the new
head. If it still cannot move the branch it saves nothing and the admin says someone updated the site at the same moment.
Reload the page, check what changed, and save again. Nothing is half-written: one action is one commit or nothing.

## Local development

Unchanged. `npm run dev` writes the files directly; commit and push them as before. If you edit locally and in the live
admin in the same hour, pull first so the next live save does not collide.
