@AGENTS.md

# yotam-site

- Read docs/README.md first.
- Read docs/product.md and docs/architecture.md before any plan.
- Add an ADR when a decision changes the architecture.

- Before any UI build or change, read `DESIGN.md` (repo root) and `web/DESIGN.md`. Use their tokens; do not invent colors, spacing or type.
- Running-system check for a UI or route change: `node .claude/skills/verify/verify.mjs --base origin/main --out <dir>` (after `npm ci` in `web/`). It screenshots the changed pages and fails on console errors; user journeys belong to drive-qa.
