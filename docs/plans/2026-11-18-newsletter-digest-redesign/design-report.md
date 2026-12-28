# Digest email: reference research (read-only)

Mobbin, shadcn and 21st.dev were unavailable. Sources used: WebSearch, WebFetch, Exa (rate-limited partway).
Limits: my fetch tools return text only, not screenshots, and reallygoodemails.com (404) and densediscovery.com (403) blocked fetching.
Confidence tags: [V] = page fetched or surfaced in search this session; [R] = recalled from my own knowledge of the publication, NOT verified here. Open each link in a browser before the review round.
Hebrew/Arabic gap: I found NO Hebrew or Arabic newsletter with a notable visual design. The only RTL material is one text-led Hebrew newsletter and technical RTL guidance. Say so in the review round; do not claim RTL visual references.

## References (principle taken, never "copy this screen")

### Illustrated masthead / identity
1. Dense Discovery - https://www.densediscovery.com/issues/ [R; fetch 403]. A numbered issue, a wordmark, and one restrained accent per issue. Principle: identity comes from a consistent masthead and numbering, not from decoration. Maps to the guide-character masthead.
2. The Margate Review (email design case) - https://proofofpixel.agency/work/the-margate-review [V]. Masthead with issue and season, a red drop cap, an editor's letter, contents with page numbers, one outlined button. 600px tables, inline styles, web fonts with safe fallbacks, 2x images with alt text, preheader. Principle: open the email like a printed quarterly (masthead, letter, contents). Closest match to the philosopher mode.
3. Chanel newsletter, cited in Canva's roundup - https://www.canva.com/learn/best-newsletter-examples/ [V, secondhand]. Principle: restraint and a single editorial image carry the brand.
4. Brafton roundup (notes a masthead illustration flowing into the opening copy) - https://www.brafton.com/blog/email-marketing/newsletter-examples/ [V, secondhand]. Principle: the illustration leads straight into the first line of text, not a separate banner.

### Per-section colour or character
5. Changelog News - https://changelog.com/news/archive [V]. Numbered issues, emoji used as a "pinch" per item, and a clear reason-to-read list on the signup page. Principle: character comes from a consistent voice plus a small, repeatable section marker.
6. The Browser - https://thebrowser.com/welcome/ [V text]. The weekday edition has five items; the Sunday Supplement is a separate edition with its own name (poem, puzzle, performance). Principle: different sections or editions get different names and moods under one frame.
7. Electric Literature - https://electricliterature.com/the-literary-newsletters-you-need-in-your-inbox/ [V text]. Three newsletters (The Commuter, Recommended Reading, a Friday roundup), each with its own job. Principle: a named section implies its own register. Applied to the digest, each mode (philosopher, together, developer) opens with its own band.

### Dev and tech, terminal or monospace feel
8. Bytes - https://bytes.dev/archives [V archive; visuals R]. Numbered issues with a playful title; a loud, joke-led voice. Principle: voice and type carry the identity, with minimal chrome.
9. Console.dev - https://console.dev/newsletter [V]. Each tool gets a fixed "What we like / Tradeoffs" structure, and the contents list is shown first. Principle: a repeatable item template and a contents list make a dense digest scannable. Maps to the Developer mode, with verified (teal) and agent (indigo) tags.
10. Pointer - https://pointerio.beehiiv.com/archive [V archive; visuals R]. A "tl;dr:" lead per item and an issue number. Principle: one-line takeaway first, then the link.
11. Dispatch Mono / Terminal Mono style specs - https://designsmd.vercel.app/design/mono--dispatch-mono and https://www.developersdigest.tech/library/design/terminal-mono [V search hits; unread]. A monospace body with one accent colour. Principle: put a dark terminal block inside a light email as an "island", which survives better than a whole dark email (see dark mode, technique 8).

### Literary and philosophy, serif editorial
12. The Marginalian Sunday newsletter - https://www.themarginalian.org/newsletter/ [V text; visuals R]. Long-form, ad-free, one reading voice. Principle: let a serif set the tone and leave the page generous and quiet.
13. Aeon - https://siiimple.com/aeon/ [V]. Berry-red lowercase serif wordmark above one full-bleed image with a white serif headline over it. Principle: this is the same move as the "newest piece in a full colour band with white text". Use it for the lead item.
14. Tablet Magazine, The Scroll - https://www.tabletmag.com/newsletter [V list]. A Jewish-culture publication whose digest is dated items with a headline-led layout. Principle: Jewish-culture content works in a plain headline-and-date digest. Use it as the sober baseline for the philosopher mode.

### RTL / Hebrew
15. Draft (Hebrew UX-writing newsletter) - https://www.drafttt.co.il/newsletter [V text only]. One emoji per issue, a one-line summary of what is inside, and an archive page. Principle: in Hebrew, a one-sentence teaser per issue and a single marker emoji. Not a visual benchmark.
16. Vibe Coding newsletter (Hebrew, RTL, inline-CSS HTML) - https://github.com/hoodini/vibe-coding-newsletter [V]. Useful only as a code reference for RTL plus UTF-8 plus inline CSS. Not a design reference.

## Techniques that make an email look designed and survive Gmail/Outlook

1. Bulletproof button, padding plus border trick, with VML only if rounded corners matter in Outlook. Outlook gives square corners and only the link text is clickable; VML fixes the corners but needs the URL twice and the Office 365 dark mode inverts the background but not the VML fill. Sources: https://www.litmus.com/blog/a-guide-to-bulletproof-buttons-in-email-design [V]; generator https://buttons.cm/ [V]. Recommendation: pill-radius for modern clients, square fallback in Outlook, accepted.
2. Image masthead with alt-text fallback. Put the guide character in a full-width image with real alt text, and set `bgcolor` plus a text wordmark in the same cell so a blocked image still reads as a masthead. Image-only buttons disappear when images are off (Litmus, above).
3. Colour bands as full-width table cells with `bgcolor` and inline `background-color`. A band is a `<td>`, not a CSS container, so it survives Gmail and Outlook. Nested VML backgrounds are not supported, so no button over a background image (https://www.campaignmonitor.com/resources/backgrounds/ [V mention]).
4. Links as colour, not underline: set `text-decoration:none` and `color` inline on every `<a>`; keep an underline or a bold weight only for in-body links, for accessibility and mixed bidi.
5. Web font with a real fallback stack. Spectral/Frank Ruhl Libre in the Margate build and Heebo/Assistant/Rubik for Hebrew (https://skills.sh/skills-il/localization/hebrew-rtl-best-practices [V]). Apple Mail and iOS load web fonts; Gmail and Outlook do not, so the fallback must itself look intentional: `'Frank Ruhl Libre', 'David', Georgia, serif`. Measure the fallback; do not rely on the web font.
6. Spacing rhythm in table cells. Use `padding` on `<td>` (not margin), a fixed 600px column, and one scale (for example 8/16/24/40). Outlook ignores horizontal padding on links (Litmus above). Body line-height around 1.7 for Hebrew (same Hebrew RTL source).
7. Numbered items and one-line "tl;dr" per item (Console, Pointer, Dense Discovery pattern, techniques 9, 10, 1). Number as large display type in the section colour; real text, not an image.
8. Dark mode that does not break the identity. Add `<meta name="color-scheme" content="light dark">` and `supported-color-schemes`; avoid pure black and white; use transparent PNGs for the masthead with a padded or outlined background; provide a dark logo variant via `@media (prefers-color-scheme: dark)` (Apple Mail, iOS) plus `[data-ogsc]` for the Outlook app. Gmail apps and Outlook desktop invert on their own, so pick midtone colours that read on both (https://www.litmus.com/blog/the-ultimate-guide-to-dark-mode-for-email-marketers [V]). Dark terminal islands are already dark, so they are the safe case.
9. RTL set at three levels: `<html dir="rtl" lang="he">`, `dir="rtl"` plus `style="direction:rtl;text-align:right"` on each table and cell (Gmail strips or ignores `dir` in places), and an LTR span or separate block for English, numbers and code, because Outlook misorders mixed runs. Column order does not auto-mirror; flip arrows and progress images by hand. Sources: https://stripo.email/blog/right-to-left-text-in-emails/ [V], https://help.knak.io/en/articles/13654132-avoid-mixed-text-direction-ltr-rtl-in-outlook-emails [V], https://experienceleaguecommunities.adobe.com/adobe-marketo-engage-27/how-do-i-code-for-hebrew-emails-171972 [V]. UTF-8 only, no legacy encodings.
10. Preheader: a hidden first `<div>` of 40-90 characters (padded with `&zwnj;&nbsp;` so body text does not leak), written as the teaser line. Used in the Margate build [V]; the Draft one-line teaser is the content model.
11. Dividers as bordered cells or a 1px-high `<td>` with `bgcolor`, not `<hr>` or CSS images. Survives Outlook; a short rule in the section colour acts as the "linocut" accent.
12. Retina images at 2x width, explicit `width` and `height` attributes, and alt text on every image (Margate build [V]); keep the digest's text real so it still reads with images off. Test in Litmus, Email on Acid or caniemail.com [R] before shipping.

## Suggested direction (for the review round)
- Frame: Margate-style masthead (issue number, week, guide character image with text fallback), then the Aeon/lead move: the newest piece in a full colour band, white text, bulletproof pill button.
- Sections: each mode gets its own band colour, number, and a Console-style fixed item template; the Developer section uses a dark terminal island.
- Constraints to confirm with Yotam: Outlook gets square corners; web fonts only in Apple Mail; the dark-mode plan above.
