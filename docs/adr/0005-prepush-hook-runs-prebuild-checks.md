# 0005 A pre-push hook runs the prebuild checks

Status: accepted (DRAFT, Yotam to confirm). Date: 2026-10-29.

## Context
A missing en.json name failed in the Vercel build instead of locally (commit c8dd6db).

## Decision
`.githooks/pre-push` runs `npm run prebuild` and the labels, messages and tokens unit tests. `web/package.json` `prepare` sets `core.hooksPath`. Skip once with `git push --no-verify`.

## Rejected options
- inferred: relying on CI only; the repo had no workflow before docs-fresh.

## Consequences
Push is slower; message and token breakage is caught before Vercel.

## Sources
.githooks/pre-push (header comment citing c8dd6db, 2026-10-29); web/package.json scripts.prepare.
