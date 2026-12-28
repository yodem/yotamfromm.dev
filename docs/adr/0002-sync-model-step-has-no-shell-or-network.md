# 0002 The Trove sync's model step gets no shell and no network

Status: accepted (DRAFT, Yotam to confirm). Date: 2026-11-19.

## Context
The job reads private Trove data and writes to a public site, the "lethal trifecta" named in that plan's research.md.

## Decision
The wrapper script does Trove reads, git and gh. The model step has no shell and no network. The private-name denylist lives outside the repo on the dev server (mode 600); the gate fails closed when it is missing. If GitHub refuses `--draft`, the PR carries a `do-not-merge` label and Yotam merges by hand.

## Rejected options
- A Claude run with Bash that does everything.
- Names in `safety-patterns.txt` (it would publish the names it guards).

## Consequences
The model cannot merge, push or fetch whatever a page says. A new publishable component needs an allow.yaml entry first.

## Sources
docs/plans/2026-11-19-yotam-site-data-and-trove-sync.md (Decisions; Yotam, Q4 and Q6).
