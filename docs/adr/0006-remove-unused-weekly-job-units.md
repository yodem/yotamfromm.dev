# 0006 The weekly content job is not scheduled

Status: accepted. Date: 2026-12-24.

## Context
The timer and the "run now" listener for the weekly content job were never switched on: no units were installed on
the dev server and the run table was empty. Installing them later would have started model calls on an unnamed model.
Yotam brings the ideas himself, and that works.

## Decision
Remove what would start the job: `ops/dev-server/` (timer, services, install guide) and
`web/scripts/content/weekly/trigger-server.mjs`. Keep the job's code, the admin pages and the run table.

## Rejected options
- inferred: removing the whole pipeline; tests and admin pages use the shared code.

## Consequences
The "run now" button has no listener; the admin says so. `docs/setup/dev-server.md` marks them as removed; other
guides under `docs/setup/` still name their variables.

## Sources
Git history of `ops/dev-server/`.
