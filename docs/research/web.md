# Web research for yotam-site (bilingual, two scenes, Vercel)

Researched 2026-10-21. Tags: [V] = verified on the page fetched this session; [S] = from search-result snippets only; [K] = my background knowledge, not re-verified. These are inputs, not decisions.

## 0. Blocker-level finding: Vercel Hobby is non-commercial

Vercel's fair-use page (last_updated 2026-09-14) says Hobby is "restricted to non-commercial personal use only." Commercial use includes "advertising the sale of a product or service" and "receiving payment to create, update, or host the site." [V] https://vercel.com/docs/limits/fair-use-guidelines

A consultant's site with an offer and a client contact path is plausibly "advertising a service." Options: (a) Pro at $20 per seat per month (https://vercel.com/docs/plans/hobby [V]); (b) keep Hobby and ask Vercel Support whether a contact-only consulting page counts; (c) host elsewhere (Cloudflare Pages, Netlify; not researched). The "free tier" premise needs Yotam's decision early.

## 1. How good personal sites work (2025-2026)

Examples (all fetched 2026-10-21 unless marked):

| Site | What to copy |
|---|---|
| Maggie Appleton, maggieappleton.com [V] | Digital garden with typed content: Essays (opinionated, long), Notes (loose), Patterns, Smidgeons, Talks, Library, plus Now and About. RSS only, no newsletter. Typed streams plus visible maturity is the garden model. |
| Josh Comeau, joshwcomeau.com [V] | Dark-mode toggle, subtle sound toggle ("Disable sounds"), categories, popular-content list, a newsletter with a human check, RSS. Playful interaction is the brand; the animated scene toggle fits this tradition. |
| Derek Sivers, sive.rs/now [V] | Originator of /now (2015). Directory at nownownow.com. A /now page doubles as a polite "no" to requests. |
| Simon Willison, simonwillison.net [V] | Mixed content types (entries, links, quotes, notes, TILs), tag counts, year archive, Atom feed, free weekly newsletter. Short formats lower the cost of posting. |
| Julia Evans, jvns.ca [V] | Friendly tone, categories, "Favorites" and "popular posts", Atom feed, weekly digest newsletter, zines on a separate commercial site. |
| Dan Abramov, overreacted.io [V] | Radically minimal: one column, title, date, subtitle. Proof that a plain dated list is enough. |
| Gwern, gwern.net/about [V] | Evergreen over dated: "modified" marks meaningful edits, a status tag (notes to finished), confidence and importance tags, monthly newsletter. Closest model for a philosopher's articles that get revised. |
| Hamel Husain, hamel.dev [V] | Consultant-educator: Blog/Notes/OSS/Teaching, a course banner on top. Note the weakness: no visible offer or contact on the home page. Do the opposite. |

Patterns worth taking:
- Home: one-sentence positioning, two entry doors (one per scene), latest writing, a clear contact link. Hamel's site shows what happens without a visible offer.
- Pages: Writing (index with tags), Projects, CV, Now, Uses (developer scene only), About, Contact.
- Garden vs dated: a dated list suits the developer "how I work" posts. Philosophy articles benefit from a "last revised" date and a status tag (Gwern, Appleton). Offering both on one site is common: dated feed plus evergreen pages.
- RSS: every example above except Overreacted's visible link offers a feed; readers expect one. One feed per scene and per language is the clean split. [K]
- Newsletter: optional. Appleton (RSS only) shows it is not mandatory. If wanted, a hosted form (Buttondown, Substack) avoids building mail infrastructure. [K, not researched]
- CV in a friendly layout: [K, not researched in depth] a web page with a timeline and short narrative per role, plus a print stylesheet and a PDF download. Keep it as structured data so the page, PDF and JSON-LD come from one source.
- Consultant offer and contact: [K] one page "Work with me" with 2-3 named engagements (e.g. AI-enablement workshop, advisory retainer), who it is for, outcome, how it starts, then a direct email plus a booking link or short form. Avoid a bare contact form with no stated offer.

## 2. Content and admin options (one admin, Vercel)

Context: Yotam is the only editor. Content is bilingual; Hebrew is RTL.

**Keystatic (git-based)**
- Auth: in GitHub mode, anyone with write access to the repo logs in at `/keystatic` through a GitHub OAuth app; env vars `KEYSTATIC_GITHUB_CLIENT_ID/SECRET` and `KEYSTATIC_SECRET`. [V] https://keystatic.com/docs/github-mode
- Limits and pricing: Keystatic Cloud pricing was not on that page; not verified. GitHub mode needs no paid service. The admin runs as Node API routes, so it needs the Next.js (or Astro with an adapter) server runtime. [V, partial]
- i18n: the docs page does not mention it [V]. Pattern is one folder or field set per locale. [K]
- Hebrew RTL editing: not documented; editor uses a rich-text field in the browser, so dir behaviour depends on browser bidi handling. Must be tested before committing.
- Lock-in: low (Markdown/MDX/JSON in repo). Effort: low.
- Note: every save is a git commit and triggers a Vercel deploy, and Hobby caps deployments at 100 per day [V].

**TinaCMS**
- Free plan: 2 users, 2 roles, community support; Enterprise adds SSO. [V] https://tina.io/pricing (project limits and self-hosting not shown there).
- Git-based, visual editing, needs Tina Cloud or self-hosted backend. i18n and RTL: not verified. More moving parts than Keystatic for one admin.

**Decap CMS**
- Backends: GitHub, GitLab, Bitbucket, Azure, Gitea/Forgejo, Git Gateway; MIT license; renamed from Netlify CMS in Feb 2023. [V] https://decapcms.org/docs/intro/
- On Vercel it needs an external OAuth client for GitHub (the docs page links to "External OAuth Clients" without detail). i18n exists as a docs section (contents not verified); RTL unverified. UI is dated; low effort, low polish.

**Sanity (hosted headless)**
- Free: 20 seats, 2 datasets (public), 250k API requests and 1M CDN requests per month, 100 GB bandwidth, 100 GB assets, 10,000 documents. [V] https://www.sanity.io/pricing Commercial-use terms not stated on that page.
- Auth: Sanity-hosted accounts (Google/GitHub/email). Content lives on their servers; GROQ lock-in is real; export is possible. i18n via plugins (document-level or field-level) [K]. RTL in Portable Text editor: untested.

**Payload (self-built on Next.js + Postgres)**
- Runs inside Next.js and deploys anywhere Next.js runs, including Vercel; any Postgres or Mongo; uploads need a cloud storage adapter such as Vercel Blob. [V] https://payloadcms.com/docs/production/deployment
- Neon Free: 1 GB per project, 100 CU-hours, scale-to-zero after 5 min (cold-start latency on first admin or comment hit), 100 projects. [V] https://neon.com/pricing
- Built-in auth, localization and access control exist [K, localization and RTL not verified on that page]. Most power and effort; overkill for one editor unless comments and admin share a database.

**MDX in repo + custom admin**
- Auth: Auth.js or a single allow-listed OAuth identity [K]. Maximum control, highest effort; you build editor, previews and media handling. Only worth it if the admin must do more than edit text (e.g. approve comments).

Trade-off summary: Keystatic (or Decap) = content as files, free, near-zero lock-in, but each edit is a deploy. Sanity/Payload = instant publish and a database, but more cost and lock-in. A hybrid is natural: git-based content plus a small Postgres only for comments and a moderation queue.

## 3. Comments (philosopher blog; readers are non-developers)

| Option | Reader login | Moderation / spam | Privacy / cost |
|---|---|---|---|
| Giscus | GitHub only (OAuth to the giscus app); or comment directly on the GitHub Discussion. Needs a public repo with Discussions on. Hebrew UI supported via `data-lang`. [V] https://giscus.app | Moderate in GitHub, not in giscus. | Free. A GitHub account is a barrier for philosophy readers. Utterances is the same model with issues [K]. |
| Disqus | Disqus/Google/social | Built-in | Ads and tracking on free tier [K]. Not recommended for a privacy-minded site. |
| Hyvor Talk | Social + email, anonymous option [K] | Moderation, spam detection [S] | Privacy-first, no ads; 14-day trial then paid, about EUR 5 per month [S]; official pricing page not reachable. https://merginit.com/blog/21062026-free-commenting-platforms-comparison |
| Remark42 (self-host) | Google, Facebook, Microsoft, GitHub, Apple, Telegram, email, optional anonymous [V] | Remove, block, notifications by email/Slack/Telegram/webhook [V] | Stores hashed id, name, avatar link; no tracking; export/delete user data; single embedded data file [V] https://remark42.com. Needs a long-running server with a persistent disk, which Vercel does not provide (separate host needed). |
| Cusdis | Anonymous name+email, no accounts [S] | Manual approval of every comment, email approve-by-link, webhooks; no spam filter [S] | Free self-host; hosted free for 1 site, 100 approved comments per month; Pro $12/year [S] https://cusdis.com (site returned 521 this session). Self-host needs Node + Postgres; not confirmed on Vercel. |
| Custom (Neon/Supabase + moderation queue) | Whatever you build: Google via Auth.js, or email magic link | Full control: queue, honeypot, rate limit, Turnstile/hCaptcha [K] | Cost is your effort (admin UI, email, abuse handling). Neon free scales to zero, so first comment after idle is slow [V]. |

GDPR notes [K, not legally verified]: the cookie-free route is anonymous comments with a consent line and a retention policy; any social login makes the provider a processor; disclose in a privacy page and provide a delete route. Hebrew readers in Israel are covered by Israeli privacy law too; check.

Observation: the choice is mostly about login friction vs control. Anonymous+approval (Cusdis-style) or Google/email login (Remark42 or custom) fit non-developers; Giscus fits only if readers already have GitHub.

## 4. Framework and i18n

**Next.js App Router + next-intl** [K unless marked]
- `[locale]` top-level segment, static generation per locale with `setRequestLocale`, middleware for redirect. next-intl docs confirm a top-level `[locale]` segment [V] https://next-intl.dev/docs/getting-started/app-router (static rendering and RTL not covered on that page).
- One framework for site, admin (Keystatic or Payload mount inside it) and comments API routes. Best fit if an admin or comment backend lives in the same app. Heavier JS than Astro by default.

**Astro**
- Built-in i18n routing: `locales`, `defaultLocale`, `prefixDefaultLocale`, `fallback`, manual routing since 4.6; `Astro.currentLocale` works on prerendered pages. RTL is not mentioned in the docs. [V] https://docs.astro.build/en/guides/internationalization/
- Ships near-zero JS by default; islands for the toggle and animation. Keystatic and Decap work with Astro (Keystatic needs the Node/Vercel adapter for the admin routes). Cross-document view transitions pair naturally with Astro's multi-page model. Admin and comments need server endpoints, which Astro supports on Vercel [K].

Trade-off: Astro wins on payload and simplicity for "mostly static"; Next wins if the admin, auth and DB live in one codebase. The animated toggle is a client island in both.

**RTL practice** [K, standard]
- Set `<html lang="he" dir="rtl">` or `lang="en" dir="ltr"` per locale at the root; set `lang` on inline foreign phrases (`<span lang="he">`).
- Use CSS logical properties (`margin-inline-start`, `padding-inline`, `inset-inline-end`, `text-align: start`) and `:dir(rtl)` or `[dir=rtl]` only for icons and direction-specific art. Mirror arrows, not logos or numerals. Wrap mixed Hebrew/English runs with `<bdi>` or `unicode-bidi: isolate`.
- Hebrew web fonts on Google Fonts (all OFL): Heebo, Assistant (sans), Frank Ruhl Libre (serif, fits philosophy), Noto Sans/Serif Hebrew, plus Rubik, Secular One [K]. I could not confirm Frank Ruhl Libre's weight range from the specimen page. Self-host via `next/font` (downloads at build and serves from your domain, no Google request) or Fontsource; subset to `hebrew` + `latin`, `font-display: swap`, preload the primary weight. Test niqqud rendering if Hebrew text with vowels appears in articles. [K]

## 5. Animation and interaction

- **Motion (framer-motion lineage, motion.dev):** `MotionConfig reducedMotion="user"` stops transform and layout animation but keeps opacity and colour; `useReducedMotion()` for custom handling. [V] https://motion.dev/docs/react-accessibility Layout animations and shared-element `layoutId` suit a word morph in React.
- **GSAP:** now free including former Club plugins (SplitText, morphing etc.), under the standard license, and commercial use is covered, after Webflow's acquisition. [S] https://webflow.com/updates/gsap-becomes-free ; install from public `gsap` npm, `gsap-trial` deprecated [S]. Official license text not read; verify at gsap.com/standard-license before relying on it. SplitText now has screen-reader handling [S]. Best for a letter-by-letter morph timeline.
- **View Transitions API:** same-document supported in Chrome, Safari and Firefox 144 [S, versions vary by source]. Cross-document (`@view-transition { navigation: auto }`, `pageswap`/`pagereveal`): Chrome/Edge 126+, Safari 18.2+, Firefox not supported or in development [S; MDN page confirms the rule [V] https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API]. Treat as progressive enhancement. Good for the scene change with a CSS-only fallback of an instant switch.
- **Lottie/dotLottie, Rive:** pre-authored vector animation runtimes; good for illustrated scenes, but a text morph between two words is better done with live type (Motion/GSAP) so Hebrew and English stay real text. Rive adds a WASM runtime [K]. Theatre.js is a timeline editor for choreographed sequences, probably more than needed [K]. Lenis is smooth-scroll; it interferes with native scroll and accessibility, and is optional [K]. None of these verified this session.
- **Fit:** a two-word morph "developer" to "philosopher" is a text/layout animation: Motion `AnimatePresence` + per-letter or SplitText-style timeline, with a CSS crossfade fallback. Scene change: animate CSS custom properties (theme tokens) with a View Transition where supported. Note that the two words are different lengths and in Hebrew a different glyph set; morphing letter-by-letter across scripts is not meaningful, so a cross-fade or mask wipe per locale is likely safer. [K]
- **Reduced motion:** honor `prefers-reduced-motion: reduce` with a swap to instant or opacity-only change, and offer an on-page motion toggle (Motion supports an `"always"` override [V]). Disable view-transition animations in the same media query (`::view-transition-*` `animation: none`) [V as snippet from MDN-guided answer].
- **Performance budgets** [K]: animate only `transform`/`opacity`; Core Web Vitals targets LCP at or under 2.5 s, INP at or under 200 ms, CLS at or under 0.1; keep animation JS under roughly 30-50 KB gzipped and lazy-load it after first paint; no animation before content is readable.

## 6. Vercel specifics

- **Agent tooling:** Vercel publishes an official plugin for coding agents, `npx plugins add vercel/vercel-plugin`; inside Claude Code a marketplace install (`/plugin install vercel`) is reported. Changelog says 47+ skills; a setup guide says 26 skills and SessionStart/SessionEnd hooks; counts conflict. [S] https://vercel.com/changelog/introducing-vercel-plugin-for-coding-agents . Vercel docs pages themselves carry the `install_vercel_plugin` line [V]. A Vercel MCP server with web-analytics tools also exists [V, link seen on docs]. Not installed or inspected (out of scope).
- **Hobby included usage (monthly):** 100 GB Fast Data Transfer, 10 GB Fast Origin Transfer, 1M CDN requests, 1M function invocations, 4 CPU-hours active CPU, 360 GB-hrs memory, image transformations 5,000, cache reads 300,000, cache writes 100,000; function max duration 300 s; 100 deployments per day; 200 projects; runtime logs 1 hour; WAF 3 custom rules; Web Analytics 50,000 events per month. Exceeding a limit generally pauses the feature for 30 days (Web Analytics 7). [V] https://vercel.com/docs/plans/hobby (last_updated 2026-09-14)
- **Implication:** a mostly static site is far inside limits. Image budget: use pre-sized assets or a small number of source images; 5,000 transformations a month is enough for a personal site. Keystatic-style commit-per-save could approach 100 deploys/day only with heavy editing.
- **Web Analytics privacy:** no third-party cookies; visitors identified by a hash of the request, session discarded after 24 h; no cross-site identifiers; URL redaction via `beforeSend`. [V] https://vercel.com/docs/analytics/privacy-policy (last_updated 2026-06-26). Whether a consent banner is needed is a legal call, not settled here.
- **Preview deployments:** every branch/PR gets a URL; Hobby has Vercel Authentication for preview and production, shareable links, and exceptions [V, Hobby page]. Useful for reviewing Hebrew layouts before publishing. Admin routes should be protected by app auth, not by relying on preview protection.

## 7. Accessibility (animated, bilingual)

Sources to read: WCAG 2.2 (https://www.w3.org/TR/WCAG22/). Verified this session: SC 2.5.8 Target Size (Minimum), AA, needs pointer targets of at least 24x24 CSS px unless spacing or an exception applies [V] https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html. The rest below is [K].

- **Language:** `lang` on `<html>` per locale (SC 3.1.1) and on inline passages in the other language (3.1.2) so screen readers switch voices. The language switch should be a real link to the equivalent page with `hreflang` alternates, labelled in its own language ("עברית", "English"), not a JS-only toggle.
- **Motion:** SC 2.2.2 (pause/stop/hide for moving content over 5 s), 2.3.1 (three flashes), 2.3.3 (animation from interactions, AAA) and `prefers-reduced-motion`. The scene toggle must be a real `<button>` with `aria-pressed` or a clear label; announce the result via text change, not only animation. Morphing text should expose a stable accessible name (e.g. `aria-label` on a wrapper, hide the per-letter spans).
- **Focus:** 2.4.7 visible focus, 2.4.11 focus not obscured (new in 2.2; sticky headers and the toggle must not cover focused items), 2.4.13 appearance AAA. After a scene change, keep focus on the toggle.
- **Contrast:** 1.4.3 (4.5:1 text, 3:1 large) and 1.4.11 (3:1 for UI components) in both scenes and both themes; check Hebrew at the chosen weights (thin Hebrew strokes lose contrast). Test mid-animation states if text stays visible.
- **Drag and pointer:** 2.5.7 dragging movements need a non-drag alternative (relevant if the toggle is a slider); 2.5.8 target size above.
- **Forms (contact, comments):** 3.3.7 redundant entry, 3.3.8 accessible authentication (no cognitive tests; affects captcha choice; prefer Turnstile or honeypots over image puzzles), labels in both languages.
- **Mirroring:** `dir` flips layout; check focus order matches visual order in RTL, and that carousels, breadcrumbs and arrows mirror.

## Recommendation inputs (not decisions)

1. Resolve Hobby vs commercial use first: Pro, a Vercel Support answer, or another host.
2. Content in git (Keystatic is the best-documented fit: single GitHub login, files in repo) versus hosted CMS (Sanity). Test Hebrew RTL typing in the chosen editor before committing.
3. Comments need their own store: anonymous-with-approval or Google/email login suit non-developer readers; Giscus excludes people without GitHub; Remark42 needs a non-Vercel host.
4. Astro for a lean static bilingual site vs Next.js + next-intl if admin, auth and database share one app.
5. Per-locale `lang`/`dir`, logical CSS, subsetted self-hosted Hebrew fonts (Frank Ruhl Libre or Heebo/Assistant pairings).
6. Animation stack: Motion or GSAP for the word morph, with a real-text fallback; View Transitions as progressive enhancement only (no Firefox cross-document support reported).
7. Reduced-motion as a design requirement: instant-switch version of the toggle plus an on-page motion control.
8. Structure to borrow: Home / Writing (per scene) / Projects / CV / Now / Work with me / Contact, with a "last revised" + status tag on philosophy articles and RSS per scene and language.
9. Analytics: Vercel Web Analytics is cookie-free by design; legal consent need unverified.
10. Build a consultancy "Work with me" page with explicit offers; the Hamel Husain example shows the gap to avoid.
