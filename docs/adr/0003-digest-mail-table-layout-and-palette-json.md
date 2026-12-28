# 0003 Newsletter digest: table layout, inline styles, palette in JSON

Status: accepted (DRAFT, Yotam to confirm). Date: 2026-11-18.

## Context
Email clients cannot resolve CSS variables, and `check-tokens.mjs` rejects colour literals in `src/**/*.ts`.

## Decision
A digest-only renderer (`web/src/lib/newsletter/digest-mail.ts`) uses an outer table, inline styles and no `<style>` block. Colours live in `mail-palette.json`, named after DESIGN.md tokens, and a unit test asserts each value appears in DESIGN.md. Light design with off-white and near-black, no pure #FFF or #000 (Yotam, 2026-11-18).

## Rejected options
- Extending `renderMail`; React Email or MJML; a prefers-color-scheme block; hex literals in the renderer.

## Consequences
Works in Gmail and Outlook with no new dependency; Apple Mail dark mode is not styled; the palette cannot drift from the site.

## Sources
docs/plans/2026-11-18-newsletter-digest-redesign.md (Decisions); docs/decisions.md (2026-11-18 round 1).
