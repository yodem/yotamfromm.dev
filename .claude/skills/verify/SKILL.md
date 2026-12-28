---
name: verify
description: "Boot yotam-site's dev server, open the changed pages headless, save screenshots and fail on console errors. Use as the running-system check for a /drive goal in this repo, after a UI or route change."
user-invocable: true
argument-hint: "[--base <ref>] [--routes /a,/b] [--out <dir>]"
allowed-tools: [Bash, Read]
metadata: {author: "Yotam Fromm", version: "1.0.0"}
---
# /verify: running-system check for yotam-site

Run `npm ci` in `web/` once, then from the repo root:

```
node .claude/skills/verify/verify.mjs --base origin/main --out /tmp/verify-shots
node .claude/skills/verify/verify.mjs --routes /,/developer --out /tmp/verify-shots
```

What it does:
- Starts `next dev -p <free port>` in `web/` retries on a new port if the port is taken, and stops it on exit (also on error or Ctrl-C): SIGTERM to its process group, SIGKILL after 5s.
- Routes come from `--routes`, or from `git diff --name-only <base>` (default `origin/main`, else `main`) mapped to routes: `web/src/app/**/page.tsx` gives its URL (route groups dropped); a changed layout, component, style or message file gives `/`; dynamic, catch-all, optional (`[...x]`, `[[...x]]`), parallel (`@slot`), intercepting (`(.)x`) and private (`_x`) segments and `admin/` and `api/` are skipped and listed.
- `--routes` entries must start with a single `/` and contain no `..`, `?`, `#`, `//` or whitespace (else exit 2); `--base` must not start with `-`; a flag with no value exits 2.
- Opens each route headless with Playwright (desktop 1280 and phone 375), saves `<out>/<name>-<width>.png` (`/` is `_root`; other bytes outside `[A-Za-z0-9.-]` become `_XX`, so `/a/b` is `a_2fb`), and prints every console error, page error and failed same-origin request.
- Exit code: 0 clean, 1 any error or a non-2xx page, 2 bad usage or the server did not start.

It checks that pages load and screenshots them. It does not walk user journeys; that is drive-qa's job (`workflow-kit/templates/drive-qa.js`). Read the screenshots before calling a UI change done, and read `DESIGN.md` (root and `web/`) before building UI.
