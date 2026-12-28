# Trove design and security research for Yotam's site

Read-only extraction from Yotam's Trove library (`trove --no-session`). Citations are Trove page numbers as returned by `items get --page N`.

Short names: **Stitch** = Autonomous UX Refactoring with Claude Code and Google Stitch. **UI/UX** = UI/UX Design Principles for AI Agents. **Awesome** = Awesome Design.md. **Vercel** = Vercel Frontend Engineering Guidelines. **Security** = Web Application Security for AI Agents. **Video** = Personal · Way of Work & AI Practice, Video Making (pp. 217-220).

## Stitch: driving Stitch from Claude Code

- DESIGN.md is the contract. Version-control it next to the code and tell Claude Code never to invent colours, spacing or type outside it (Stitch, p. 6).
- Stitch token values are probabilistic. Validate every generated numeric value against DESIGN.md after each generation (Stitch, pp. 6, 20).
- Treat Stitch HTML as the visual spec, not production code. Extract tokens to CSS variables or Tailwind config before writing components (Stitch, p. 9).
- Build small stateless presentational components first. Keep app state, such as admin auth, in containers, not in generated components (Stitch, p. 9).
- Export choice: HTML/CSS or Tailwind are usable starting points. React export is beta and needs significant cleanup (Stitch, p. 6).
- Run Claude Code headless, in a worktree, with a budget and turn cap, and no auto-merge: `claude -p "..." --model opus --output-format json --worktree --max-budget-usd 10 --max-turns 50`. Never use `--dangerously-skip-permissions` (Stitch, p. 7).
- Human-reviewed PR is the default. Fully automated changes are only for cosmetic updates with rollback (Stitch, p. 12).
- Visual regression: capture baselines before the change. Thresholds are under 0.1% pixel diff for cosmetic changes and under 1% for layout; review full redesigns by hand (Stitch, p. 13).
- Secrets: Claude Code can read `.env` and keys unless sandboxed. Keep site secrets out of its reach (Stitch, p. 20).
- Pitfalls: standard tier is 350 generations a month, experimental 50 (Stitch, p. 6). Custom design systems may need manual mapping (Stitch, p. 6). No public end-to-end Stitch plus Claude Code demo exists (Stitch, p. 20).
- Prompts: the book gives one prompt shape, a non-interactive refactor from exported HTML using DESIGN.md tokens, with "Do NOT auto-merge" (Stitch, p. 7). It publishes no per-screen prompt templates (Stitch, p. 20). The book targets refactoring existing sites, so a greenfield flow is an extrapolation.

## UI/UX Design Principles: hierarchy, type, colour, dark mode, motion, forms, navigation, accessibility

Typography and hierarchy
- Choose sizes only from the scale 12, 14, 16, 18, 20, 24, 30, 36, 48, 60, 72px. Use 5-7 sizes (UI/UX, p. 4).
- Apply the squint test. Separate roles with size, weight and space together, since adjacent steps at 1.125-1.2 do not separate by size alone (UI/UX, p. 4).
- Use `font-size` in rem with a 100% root. Body line-height 1.5, headlines 1-1.15. Keep measure at 45-75 characters, about 35em (UI/UX, p. 4).
- Limit to two typefaces with at least five weights (UI/UX, p. 4).

Colour and dark mode
- Author colours in OKLCH and store hex. Build 9 shades per hue. Tint greys at 3-8% chroma. Avoid #000 for text or backgrounds (UI/UX, p. 5).
- Never ship dark mode by inverting light. Light-on-dark type needs one weight step up, more line-height and more tracking (UI/UX, p. 4).
- Contrast: 4.5:1 for text, 3:1 for UI components and focus rings. Never rely on colour alone (UI/UX, p. 14).
- Pick light or dark from the use scene, not from the subject category. Refuse the cream, serif and terracotta cluster unless the brief asks for it (UI/UX, p. 5).

Motion
- Enter 250ms with a 12px translate. Exit 150ms with a 4-8px translate. No bounce or spring on dismiss (UI/UX, p. 10).
- Use `transition` for hover, focus and open/close states, and keyframes only for one-shot or looping sequences. Never `transition: all` (UI/UX, pp. 10, 14).
- Stagger list and card items by 50-100ms, with the whole cascade capped near 400ms (UI/UX, p. 10).
- Icon swaps take about 200ms with bounce 0 (UI/UX, p. 10).
- Respect `prefers-reduced-motion`: remove decorative motion, keep only essential state changes. No autoplay audio. Provide pause controls for moving content longer than 5s (UI/UX, p. 14).

Forms (contact form)
- Single column, labels above inputs, no placeholder used as label (UI/UX, p. 12).
- Validate on blur, not on each keystroke. Each error says what went wrong, why and how to fix it. Keep valid input when submission fails (UI/UX, p. 12).
- Touch targets at least 44px (UI/UX, pp. 12, 13).

Navigation and responsive
- Persistent nav: logo to home, sections, search and utilities, in the same place on every page. Each page answers where am I, what are my options, how do I get back (UI/UX, p. 8).
- Design mobile-first from 375px. Keep primary actions in the bottom third. Use a hamburger or up to five bottom tabs. Never disable pinch-zoom (UI/UX, p. 13).
- Allow button labels to grow 30-50% for internationalisation, which matters for Hebrew and English sharing one layout (UI/UX, p. 13).

Accessibility
- Declare `lang` on `<html>` and on inline switches. Use a visually-hidden utility class for screen-reader-only text, never `display:none` (UI/UX, p. 14).

## Awesome Design.md: what a DESIGN.md contains

- Each example system is a fixed nine-part file: visual theme, colour roles, typography, component styles, layout and spacing, depth, do's and don'ts, responsive behaviour, and an agent prompt guide with an iteration guide (Awesome, p. 2).
- Airbnb (p. 2): one accent colour, 8px base spacing, radii 8/14/20/32px, three-layer card shadow, near-black text instead of pure black. Use it as the model for the token file and the agent prompt guide.
- Apple (p. 4): a dark surface ramp (#272729 to #2a2a2d) and a `#000000` dark page background. This conflicts with UI/UX p. 5 (no true black), so take the ramp idea and keep the UI/UX background rule.

## Vercel Web Interface Guidelines (Part 3)

- Forms: `<label htmlFor>`, `aria-invalid` and `aria-describedby` on inputs, `role="alert"` on error text, and the right `inputMode` per field type (Vercel, p. 4).
- Animation: a `prefers-reduced-motion: reduce` block shortens durations. Animate `transform` and `opacity` only (Vercel, p. 4).
- Dark mode: colours as CSS custom properties on `:root`, overridden under `[data-theme='dark']` (Vercel, p. 4).
- i18n: format dates with `Intl.DateTimeFormat`. Use logical properties (`margin-inline-start`, `padding-inline-end`) so RTL works (Vercel, p. 4).
- Performance targets: LCP under 2.5s, CLS under 0.1 (Vercel, p. 4).

## Security: admin auth, comments, CSP and headers

Admin login (single admin)
- Hash with bcrypt (cost 12), scrypt or argon2. Never use fast hashes (Security, p. 5).
- Identical failure responses, including a dummy hash compare, so usernames cannot be enumerated (Security, p. 5).
- Progressive delays and lockout. Rate-limit by both username and IP (Security, p. 5).
- MFA for sensitive accounts. Regenerate the session on login (Security, p. 5).

Sessions
- Cookie `__Host-` prefix with `Secure; HttpOnly; SameSite=Strict` and `Max-Age` (Security, p. 6).
- 128 bits of randomness. Invalidate server-side on logout. Use both idle and absolute timeouts. Never put tokens in URLs (Security, p. 6).

Comments and contact form
- Stored XSS is critical. Output-encode for the context. Render comment text as plain text (React escaping). Use DOMPurify only if rich text is allowed (Security, p. 4).
- Validate link URLs against an allowlist of `http:`, `https:` and `mailto:` (Security, p. 4).
- CSRF: SameSite cookies plus a hidden token on forms. Never change state on GET (Security, p. 10).
- Mass assignment: separate input schema per operation with an explicit writable-field allowlist. Validate all input with schemas (Security, p. 8).
- Rate limits, example values: login 5/min per IP, API writes 20/min per user, uploads 5/min. Apply a similar limit to comment POST (Security, p. 8).
- Spam defence (honeypot, CAPTCHA, moderation) is not covered in the pages read (Security, pp. 4-13 read).

Headers and CSP
- CSP with nonces and `strict-dynamic`, `object-src 'none'`, `frame-ancestors 'none'`. Deploy as `Content-Security-Policy-Report-Only` first (Security, p. 13).
- Also set HSTS, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` that disables unused features, and `X-XSS-Protection: 0` (Security, p. 13).
- Caveat, not in the book: nonce CSP needs per-request rendering. A fully static export needs hashes instead. Check against the framework before choosing.

## Video: which tool for a short site intro or explainer (pp. 217-220)

- Decision rule: an explainer for people who must read (steps, Hebrew text) uses Remotion, free for individuals and teams up to 3 (Video, pp. 217, 219, 220).
- A character story at $0 uses HyperFrames with three.js. Godot is for lighting depth only (Video, p. 217).
- A filmed look means Kling, with the credit budget fixed first. 40 seconds with audio cost about 360 credits (Video, pp. 217, 219).
- Skip GUI-only tools for agent work (ArtCraft, Video, p. 217). HeyGen was dropped because its API wallet had no top-up (Video, p. 217).
- Hebrew: render in a Hebrew font with `dir="rtl"` in its own text node, never mixed with Latin in one node (Video, p. 219).
- Traps: Tripo free models are non-commercial (Video, p. 220). Mixamo files cannot be redistributed (Video, p. 220). Target -3 dBTP before AAC encode (Video, p. 220). A pitch-style look must not read as a fantasy game (Video, p. 220).
- Verify with ffprobe and stills from the final file. A settled pane state is not completion (Video, p. 218).
- Recommendation for a short intro: Remotion, since it matches a React stack. Check Hebrew on rendered stills.

## Design system skeleton

Two axes: scene (developer, philosopher) and theme (light, dark). Set `data-theme` and `data-scene` on `<html>`. Theme sets the role tokens. Scene overrides only hue and accent tokens (Vercel, p. 4; UI/UX, p. 5).

Colour roles, per theme (`[data-theme]`)
- `--color-bg`, `--color-surface`, `--color-surface-raised`. Dark raises surfaces lighter, not inverted (UI/UX, p. 4; Awesome, p. 4).
- `--color-text` (4.5:1 minimum), `--color-text-muted` (UI/UX, p. 5 warns that #9CA3AF fails on white).
- `--color-border` (3:1 for inputs), `--color-focus` (3:1 against both neighbours), `--color-accent`, `--color-accent-hover`, `--color-danger`, `--color-success` (UI/UX, p. 14).

Scene colour, per scene (`[data-scene]`)
- `--scene-hue` (OKLCH) and nine shades `--scene-accent-50` to `-900` (UI/UX, p. 5).
- Grey ramp with tinted chroma: developer about hue 210, 5-8%; philosopher about hue 40, 4-6%. Avoid the cream, serif and terracotta cluster (UI/UX, p. 5).

Type
- `--text-xs` 12, `--text-sm` 14, `--text-base` 16, `--text-lg` 20, `--text-xl` 24, `--text-2xl` 36, `--text-display` 60px (UI/UX, p. 4).
- `--leading-body` 1.5, `--leading-heading` 1.15, `--leading-caption` 1.6 (UI/UX, p. 4).
- `--tracking-heading` -0.02em, with -0.04em as the floor (UI/UX, p. 4).
- `--measure` 35em (UI/UX, p. 4). Weights 400 body, 500 UI, 600 section, 700 page title (UI/UX, p. 4).
- Dark block: one weight step up and slightly more leading for body. Exact values are a proposal to test (UI/UX, p. 4).

Spacing and shape
- `--space-1` 4px, `-2` 8px, `-3` 12px, `-4` 16px, `-6` 24px, `-8` 32px, `-12` 48px, `-16` 64px. Base 8px (Awesome, p. 2). Express in rem (UI/UX, p. 4).
- `--radius-sm` 8px, `--radius-md` 14px, `--radius-lg` 20px, `--radius-pill` 9999px (Awesome, p. 2).
- `--hit-min` 44px for tap targets (UI/UX, p. 12).

Motion
- `--dur-hover` 180ms (150-250ms band, UI/UX, p. 10). `--dur-enter` 250ms. `--dur-exit` 150ms. `--dur-icon` 200ms.
- `--stagger` 60ms, capped at 400ms total (UI/UX, p. 10).
- `--ease-out` cubic-bezier(0.25, 1, 0.5, 1), ease-out-quart, with no bounce. Use ease-in for exits and ease-in-out for toggles (UI/UX, pp. 10, 14).
- Reduced motion: `@media (prefers-reduced-motion: reduce)` sets durations to 0ms and removes decorative motion (UI/UX, p. 14; Vercel, p. 4).

Bilingual
- `<html lang>` and `dir` switch per language. Hebrew blocks get `dir="rtl"` and `lang="he"` (UI/UX, p. 14; Video, p. 219).
- Use logical properties everywhere (Vercel, p. 4). Allow 30-50% label growth (UI/UX, p. 13).

Gaps: no spam-defence guidance in the Security pages read. No prompt templates in Stitch (p. 20). Hebrew line-height and font sizing are not covered in these books and need testing on rendered pages.

## Pages read

- Stitch (cmn65gqw504bllc0znf83oq6k): TOC; pp. 6, 7, 9, 12, 13, 16, 20.
- UI/UX (cmmfdl2z503qep10zhi9dp1m4): TOC; pp. 4, 5, 8, 10, 12, 13, 14.
- Awesome (cmnm3t8zu00w2oc0zznp2v0n1): TOC; pp. 2, 4.
- Vercel (cml7xk722002foc0zffpwbp9v): TOC; p. 4.
- Security (cmmj33tuj00pumw01eqmthzdh): TOC; pp. 4, 5, 6, 8, 10, 13.
- Video (cmv2pma4n0kqi0jl9opqfqys7): pp. 217, 218, 219, 220 (pp. 217-220 only; TOC not needed beyond these).
