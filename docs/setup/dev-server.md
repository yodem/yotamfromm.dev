# Dev server

The dev server (`user@dev-server` on the tailnet, see `~/.config/herdr-exec.toml`) runs the heavy steps.
The weekly content job's timer and its "run now" listener were removed
([ADR 0006](../adr/0006-remove-unused-weekly-job-units.md)). The Mac runs only `tsc` and small single test files.

## Heavy steps from the Mac: `scripts/remote.sh`

`scripts/remote.sh <worktree> '<command>'` mirrors the worktree one way, Mac to server, into
`~/dev/yotam-site-remote/<worktree>`. It runs `npm ci` only when the lockfile changed, runs the command under Node 22,
and copies back only `$PULL` paths and `shots/`. Examples:

- `scripts/remote.sh wt-r2 'cd web && npx vitest run --no-file-parallelism'`
- `scripts/remote.sh wt-r2 'cd web && npm run build && npx playwright test'`
- `MIRROR=<name> scripts/remote.sh wt-r2 '…'` gives a separate copy, so parallel runs don't share `node_modules`.

The server is shared and often loaded: always pass `--no-file-parallelism` to vitest there.

## Gotchas

- A server started over ssh needs `setsid nohup`. Free its port by killing the holder's PID: `pkill` on the npm wrapper
  leaves stale servers.
- `pkill -f "npm ci"` inside an ssh command also kills the ssh session's own shell.
- An `npm ci` under a running `next dev` breaks it: restart it after installs.
- `rsync --delete` removes marker files that exist only on the server unless they are excluded.
- Tailscale Funnel from the Mac cannot point at another machine (it timed out): run Funnel on the dev server. Exposing a
  server publicly is your step; the auto-mode guard blocks an agent from doing it.

## Secrets on the dev server

Keep every dev-server value in one env file that only you can read. Never put it in a repo folder.

```sh
! ssh user@dev-server 'mkdir -p ~/.config/yotam-site && umask 077 && touch ~/.config/yotam-site/weekly.env && chmod 600 ~/.config/yotam-site/weekly.env'
! ssh -t user@dev-server '${EDITOR:-nano} ~/.config/yotam-site/weekly.env'
```

Put `NAME=value` lines in it, taking the names from `web/.env.example`. A run by hand needs:
- `PIPELINE_WEBHOOK_SECRET`: the **same** value on the server and on Vercel. Generate it into the env file, then
  copy it to Vercel without printing it:
  `! ssh user@dev-server 'echo "PIPELINE_WEBHOOK_SECRET=$(openssl rand -hex 32)" >> ~/.config/yotam-site/weekly.env'`
  `! ssh user@dev-server 'grep ^PIPELINE_WEBHOOK_SECRET= ~/.config/yotam-site/weekly.env | cut -d= -f2-' | vercel env add PIPELINE_WEBHOOK_SECRET production`
- `PIPELINE_WEBHOOK_URL=https://<site>/api/pipeline/webhook/`: where the job posts its webhook events.
- Optional: `EXA_API_KEY` (web research, stub when unset), `GEMINI_API_KEY` together with `CONTENT_GEMINI_ENABLED=1`
  or `IMAGE_GEMINI_ENABLED=1` (both off until you set a budget), `GOOGLE_APPLICATION_CREDENTIALS` ([ga4.md](ga4.md)),
  and `DATABASE_URL` for a Neon branch ([neon.md](neon.md)).

For a run by hand, use one shell on the dev server, at the root of a checkout of this repo with the code committed
(the job refuses to run otherwise):

1. Use the Node version in `web/.nvmrc` (24): `nvm use 24`.
2. Install the packages: `(cd web && npm ci)`.
3. Check that Claude Code is installed and signed in for this user: `claude --version`, and `claude` once to sign in.
4. Dry run (stub steps, no model, nothing written to `web/content/items`); it exits 0:
   `node web/scripts/content/weekly/weekly.mjs dry-run`
5. Load the env file in this shell only: `set -a; . ~/.config/yotam-site/weekly.env; set +a`
6. Stage 1 (proposals): `node web/scripts/content/weekly/weekly.mjs run --stage 1 --trigger manual`
7. In the admin area (`/admin/runs/`), type your thesis, tick the claims to keep and approve. Stage 2 does not start
   without this.
8. Stage 2 (drafts): `node web/scripts/content/weekly/weekly.mjs run --stage 2 --trigger manual`

## "Run now" from the admin (removed)

The dev-server listener and `PIPELINE_TRIGGER_URL` are no longer used
([ADR 0006](../adr/0006-remove-unused-weekly-job-units.md)). Leave the variable unset: the button stays off.

## Notifications

`PIPELINE_NOTIFY_TO` (on Vercel) receives the pipeline mails: proposal ready, draft ready, run failed. In mail test
mode ([resend.md](resend.md)), only the `OWNER_EMAIL` address receives real mail, so set the two to the same address.

## What never runs here without you

No push, no deploy, no publish. Drafts stay drafts until you click publish in `/admin`.
