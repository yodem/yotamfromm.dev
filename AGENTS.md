# yotam-site

Yotam's bilingual (en/he) personal site: Next.js app in `web/`, markdown content, voice and design docs.
Read `docs/README.md`, `docs/product.md` and `docs/architecture.md` before any plan.

## Layout

- `web/`: the Next.js app (src, messages, tests, public, vercel.json). Run npm commands here.
- `web/content/`, `content/`, `content-runs/`: published and in-progress content (markdown with frontmatter).
- `voice/`: writing voice rules. `design/`, `DESIGN.md`, `web/DESIGN.md`: design tokens and rules.
- `docs/`: product, architecture, ADRs, setup, plans (index in `docs/README.md`).
- `scripts/`: repo tooling (`verify`, `verify.sh`, `docs-fresh.py`, `smoke.sh`, `test-integrity.sh`).
- `.claude/skills/`: repo skills (content pipeline, `verify` running-system check).
- `ops/`, `private/` (git-ignored): operations notes and private material.

## Verify

- `scripts/verify` runs lint (message keys, design tokens), type check, vitest, then the build. It prints `verify: PASS` or `verify: FAIL <stage>`.
- `scripts/verify --fast` runs lint and the label/message/token tests only; the pre-commit hook uses it.
- Run `cd web && npm ci` first; a missing `node_modules` fails verify.
- `scripts/verify.sh` is the older script the `ci` workflow runs; `scripts/verify` is the kit entry point. No kit workflow: the test-integrity gate guards `.github/workflows/**` and `scripts/verify.sh`.
- UI or route change: also `node .claude/skills/verify/verify.mjs --base origin/main --out <dir>` (screenshots, console errors).

## Conventions that cause mistakes if unknown

- Read `DESIGN.md` and `web/DESIGN.md` before any UI change; use their tokens, never invent colors, spacing or type.
- Every user-facing label needs an `en.json` and `he.json` key; `check:messages` fails the build otherwise.
- Do not weaken or delete tests; `scripts/test-integrity.sh` gates this in CI.
- Add an ADR in `docs/adr/` when a decision changes the architecture.
- Never read or commit `.env*`, `private/` or credentials; `web/.env.example` lists variable names only.
- Local commits are fine. A /drive run pushes its branch, opens its PR and merges through `drive/merge_gate.py` per `drive/grants.md`. Force-push and pushes to main are refused by the push guards. Deploys and anything else outward need Yotam's go-ahead.
- Git hooks live in `.githooks/` (pre-commit, pre-push); `scripts/install-hooks.sh` enables them.

## Pointers

- Setup of Vercel, Neon, Resend, GA4 and keys: `docs/setup/`. Design history: `docs/ui-components.md`, `docs/interface-v3.md`.
