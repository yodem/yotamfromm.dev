# Research: weekly digest email redesign (2026-11-18)

Method: WebSearch/WebFetch only (Trove not consulted). Source quality is mostly vendor and practitioner blogs; no primary client documentation except Resend and Litmus. Items marked UNVERIFIED are single-source or gaps. Verify with a real send (Gmail web/iOS/Android, Apple Mail, Outlook desktop) before trusting any row.

## 1. Email HTML in 2025-2026

- Tables stay the safe layout. Flex/grid are poorly supported, especially Outlook. Common pattern: outer 100%-wide table, inner table capped at 600px; "ghost tables" in MSO conditional comments keep Outlook from collapsing div layouts. Source: https://dev.to/mailpeek/the-complete-guide-to-email-client-rendering-differences-in-2026-243f ; summary of several guides via search (same query result set, e.g. https://marka-site.pages.dev/blog/html-email-best-practices-2026).
- Outlook desktop (Word engine): border-radius ignored (square), background-color works, padding on `<p>`/`<div>` inconsistent, `max-width`/`min-width` ignored, media queries ignored, web fonts unsupported (falls back to Times New Roman, skipping the stack). Source: mailpeek guide above. Implication: put `width="600"` on the table and padding on `<td>`, not div.
- Gmail: keeps border-radius, background-color, padding, max-width; strips `@font-face` except Roboto/Google Sans; desktop Gmail ignores media queries, mobile Gmail supports them. Source: mailpeek guide. Ground truth per feature: https://www.caniemail.com/features/ (not read in detail).
- Apple Mail (WebKit): supports essentially everything incl. web fonts, media queries, `prefers-color-scheme`. Source: mailpeek guide.
- Dark mode (Litmus chart, Feb 2025): Apple Mail honors `@media (prefers-color-scheme: dark)`, and needs `color-scheme`/`supported-color-schemes` meta ("light dark") for it. Gmail iOS = full invert, Gmail Android = partial invert, Gmail desktop = no change; Gmail apps do not support the media query. Outlook 2021/365 Windows = full invert, no targeting; Outlook.com and mobile apps = partial invert; Outlook Android needs `[data-ogsc]` selectors. Source: https://www.litmus.com/blog/the-ultimate-guide-to-dark-mode-for-email-marketers/
- Avoid pure #FFFFFF / #000000: triggers the most aggressive inversion in Gmail and Outlook and causes eye strain; use off-white/near-black midtones. Add a translucent outline to transparent PNG logos. Sources: Litmus dark-mode guide; mailpeek guide.
- Do not rely on borders/shadows for hierarchy in dark mode (they disappear in some implementations). Source: search summary (practitioner guides, UNVERIFIED single-sourced).
- RTL: set `dir="rtl"` plus inline `direction:rtl; text-align:right` on each container/cell rather than only on `<html>`; columns are not mirrored automatically; direction-bearing graphics (progress bars, arrows) must be redrawn; numerals stay LTR; avoid italic for Hebrew/Arabic; add line spacing; don't underline RTL body text. Source: https://stripo.email/blog/right-to-left-text-in-emails/ (fetched; the dir-on-every-element advice comes from search summaries of tempmail.us.com and an emaillistvalidation.com blog, low quality, UNVERIFIED).
- Outlook RTL pitfalls: mixed LTR/RTL inside one paragraph can reorder words and misplace punctuation; keep LTR and RTL content in separate blocks/paragraphs; `dir` on `<tr>` may not flip layout in Outlook (a Marketo thread reports a div wrapper inside cells worked). Sources: https://help.knak.io/en/articles/13654132-avoid-mixed-text-direction-ltr-rtl-in-outlook-emails ; https://experienceleaguecommunities.adobe.com/adobe-marketo-engage-27/progress-bar-module-to-display-right-to-left-203252 . Implication for us: English titles (developer mode) inside Hebrew sentences will hit this; wrap each in `<bdi>` or its own `dir="ltr"` span/cell and test in Outlook.
- Gmail clips HTML over ~102KB (stated in mailpeek guide: externally hosted images don't count toward it). Hand-rolled inline CSS inflates size quickly; keep the digest small.

## 2. React Email / MJML vs string templates

- React Email: Resend-maintained, JSX components, `render()` and `toPlainText()` give a plain-text part; `Button` emits MSO conditionals; `dark:` Tailwind classes are ignored in Gmail, Outlook Windows, Yahoo; render is async; Node 20.19+/22 floor in recent majors; frequent major releases (2.0.0 Jan 2024 to 6.0.0 Apr 2026, i.e. API churn). Source: https://nuntly.com/email-frameworks/react-email-vs-mjml ; https://nuntly.com/email-frameworks/react-email
- MJML: tag DSL compiled to table HTML; `mj-section` handles MSO wrappers and VML backgrounds; `mj-button` has no VML so rounded corners vanish in Outlook; no plain-text output; no dark-mode support in v5; v6 in alpha with changed defaults. Source: nuntly comparison above.
- The preview server's "client switching" is simulated, not real rendering; both authors advise real sends to real clients. Sources: https://www.pkgpulse.com/guides/best-react-email-libraries-2026 ; nuntly.
- Resend: if `text` is omitted, Resend generates plain text from `html` (or `react` with the Node SDK); pass `text: ""` to opt out or send your own. Source: https://resend.com/changelog/automatic-plain-text-emails and https://resend.com/docs/api-reference/emails/send-email
- Judgment (mine, not sourced): for one digest template with 3 sections, a string template plus a few small typed helper functions (section(), item(), button()) keeps existing HTML-asserting unit tests valid and adds no dependency or async render. React Email earns its place if more email types (welcome, confirm, per-mode) are planned or if you want Resend's visual editor/preview; MJML adds a build step and gives no plain text or dark mode. A middle path: keep strings now, structure helpers so a later port is mechanical.

## 3. Images

- Only Outlook desktop (2007-2019, 365 Windows/Mac, Outlook for Mac), and AOL block images by default; other webmail/mobile show them. Source: https://www.litmus.com/blog/the-ultimate-guide-to-email-image-blocking
- Keep key content and CTAs as live text/bulletproof buttons; give images a background-colour fallback; write descriptive alt for meaningful images, empty alt for decorative; styled alt text (font-size/color via inline style) helps when blocked. Source: Litmus image-blocking guide; https://www.litmus.com/blog/the-ultimate-guide-to-styled-alt-text-in-email/
- Always set `width`/`height` attributes and absolute https URLs (shown in Litmus examples but not stated as a rule there; standard practice, treat as UNVERIFIED rule). Gmail image proxying and exact size/retina guidance not found; practical rule: render cover at 2x of display width (e.g. 1200px for 600px slot), keep each under roughly 200KB, JPEG/PNG not WebP/AVIF/SVG (compat claims UNVERIFIED, check caniemail).
- Sites using Next/Image `/_next/image` URLs or relative paths will break in email; use a stable absolute origin URL.

## 4. Digest structure and engagement

- Hero/featured first: put the most important item right after header; headline + 2-3 sentence summary + one CTA button; don't open with a minor item. Secondary items as a browsable block with thumbnail, short headline, one-sentence blurb, read-more link. One primary CTA per section, specific action text, placed after context. Footer: name/address, preferences, working unsubscribe. A 3/2/1 format (3 items, 2 recommendations, 1 question) suits curated letters; a reply-inviting feedback section builds two-way engagement. Source: https://tabular.email/blog/elements-of-a-newsletter (single vendor blog; no engagement data given).
- Intro length: no evidence found for an optimal intro length; the only sourced guidance is "short". Our 2-sentence intro is consistent with it but is a design choice. GAP.
- Preheader: should extend, not repeat, the subject; inboxes show roughly 35-50 chars on mobile (Campaign Monitor via Beehiiv), other sources cite 80-100 or up to 130. Put the key text first, and pad the rest. Sources: https://www.beehiiv.com/blog/email-preview-text-examples ; https://typecount.com/blog/email-subject-line-length ; https://www.brevo.com/blog/email-preview-text/
- Subject line: sources cluster at 30-50 characters (36-50 per Backlinko via Campaign Monitor; 40-60 for newsletters from one source). Hebrew lengths not covered. "Name the top item in the subject" is common editorial practice but I found no data for or against; GAP, treat as hypothesis to A/B (Resend broadcasts can be compared on opens/clicks).
- TLDR: opening sponsor, then topic-grouped sections of short summaries with reading times, then misc reading and quick links; ~5 min read; multiple editions per topic. Source (third-party captures, structure may vary): https://www.sequenzy.com/email-examples/brands/tldr/emails/anthropic-s-1-leaks-tesla-spacex-merger-talks-increase-your-slope ; https://daily.dev/blog/tldr-newsletter-review-worth-subscribing/
- Substack sections, Stratechery, Every: no usable source found in this pass. GAP.
- "See all" per section: no sourced data; a per-section link to the mode's index page is consistent with "one CTA per section" above.
- Plain text part: Resend auto-generates from HTML (see 2) and notes it helps deliverability and non-HTML clients; send your own `text` if wording control matters (source: Resend changelog above).

## 5. Accessibility

- Source for all bullets: https://www.litmus.com/blog/the-ultimate-guide-to-email-accessibility-making-emails-for-everyone/ unless noted.
- Set `lang` on `<html>` (helps screen reader pronunciation; NVDA supports 80+ languages). For mixed Hebrew/English, mark English spans `lang="en"`.
- `role="presentation"` on layout tables so screen readers don't read cell by cell (Litmus text is internally inconsistent on this; standard WCAG/ARIA practice for layout tables).
- Use real `<h1>/<h2>/<h3>` and `<p>`, supported in all clients; use margin rather than padding on them. For us: h1 = digest title, h2 = each mode section, h3 = items.
- Contrast: Litmus gives no number; WCAG 1.4.3 AA is 4.5:1 for body text (https://accessible.org/email-accessibility/). Check each mode's accent colour against both light background and its inverted form.
- Body text at least 14px, bump to 16px on mobile via media query; line-height about 1.5; live text instead of text-in-images (also survives dark mode and zoom).
- Link text descriptive ("Read: <title>"), never "click here".
- All images need `alt`; decorative ones `alt=""`.
- Colour must not be the only carrier of meaning: matters for three "mode characters" distinguished by colour; also label each section with text.

## Implications for this redesign

1. Keep string templates for now; extract small helpers (section, item, button) and keep tests asserting HTML. Revisit React Email only if more email types appear.
2. Layout: outer 100% table, inner `width="600"` table with `max-width:600px`; padding on `<td>`; no flex/grid; buttons as padded `<td>` with background colour plus `<a>`; keep total HTML well under 102KB.
3. Hebrew-first: `<html lang="he" dir="rtl">`, plus inline `dir`/`direction`/`text-align:right` on each table and key cell; wrap English titles in `<bdi>` or separate `dir="ltr"` blocks; test in Outlook desktop and Gmail.
4. Section character via colour/typographic accents on safe properties (background colour, left/right border on td, heading colour); accept square corners in Outlook; no web fonts except as progressive enhancement over a system stack (Gmail strips, Outlook ignores).
5. Dark mode: add `color-scheme: light dark` meta plus a `prefers-color-scheme` block for Apple Mail only as enhancement; choose off-white/near-black base so forced inversion in Gmail/Outlook still reads; check each accent in inverted form.
6. Structure: title, 2-sentence intro, featured item first (headline + 2-3 sentence blurb + one button), then one section per mode with its items and a per-section "all posts" link, then a reply/feedback line and footer with unsubscribe.
7. Covers: absolute https URLs, `width`/`height`, descriptive `alt`, 2x JPEG, background-colour fallback; never put the CTA or title in an image.
8. Subject names the top item, 30-50 chars; preheader extends it (key text in first ~40 chars). Treat "names top item" as an A/B hypothesis, not a proven rule.
9. Send explicit plain-text `text` built from the same data (or rely on Resend's auto text and assert it).
10. Accessibility: lang attributes, role="presentation" on layout tables, h1/h2/h3, AA contrast for each mode accent, 16px mobile body, descriptive links.
11. Open gaps worth a follow-up if the decision matters: caniemail per-feature checks (border-radius, `<bdi>`, `dir`), Substack/Stratechery/Every layouts, Hebrew subject-line length.
