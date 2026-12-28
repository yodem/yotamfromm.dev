# yotam-site

Yotam Fromm's personal site, <https://yotamfromm.dev>. Hebrew-first: two locales with no URL prefix, Hebrew (RTL) by default and English for the developer section. Three modes:
מפתח (`/developer`), יחד (`/together`) and פילוסוף (`/philosopher`), with one newsletter.

## Layout

- `web/`: the app (Next.js 16, React 19, next-intl, NextAuth, Neon Postgres, Resend). This is the Vercel root directory.
  - `web/content/`: published Markdown items (`items/<mode>/<slug>.md`), the CV facts and labels.
  - `web/DESIGN.md`: the token contract. Gate: `web/scripts/check-tokens.mjs`.
- `DESIGN.md`: the design contract source. Change a value here first, then copy the `css` block to `web/DESIGN.md`.
- `content/`, `voice/`: house style, character and per-mode voice files used by the content pipeline.
- `.claude/skills/content/`: the `/content <step>` skill, the content pipeline (ideate, outline, draft, revise).
- `docs/`: spec, plans, and setup guides (`docs/setup/`: Vercel, Neon, Resend, GA4, GitHub OAuth, publishing, dev server).
- `design/stitch/`: Stitch design record.

## Work on it

```sh
cd web
npm ci
npm run dev        # next dev
npm test           # vitest
npm run test:e2e   # playwright
npm run build      # checks messages and tokens, then next build
```

Secrets live in `.env*` (git-ignored); see `docs/setup/keys.md`. History of the earlier Astro two-mode build
(v2) is in git history and the `site/v2` branch of `~/dev/yotam-site`.
