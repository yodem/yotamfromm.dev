# yotam-site v2: spec for Yotam's review

Status: **draft v2, 2026-10-21, updated with Yotam's first answers (§13).** Design phase only. Nothing is built, installed or deployed. Yotam reviews this before
the build starts. The static build from earlier today (commits `a017495..5a3b267`) is a throwaway spike. What
carries over: the content inventory (`docs/content-inventory.md`), the source map (`sources.md`), the public-safety
gate (`scripts/safety-check.sh` with its tests) and the screenshot script.

Research behind this spec: `docs/research/web.md` (web, with URLs), `docs/research/trove-design.md` (design, Stitch,
security, video, with Trove pages), `docs/research/trove-content.md` (facts for the content, with safety flags).
Citations below use the same short names: UI/UX, Stitch, Security, Vercel, Awesome, Video.

---

## 1. What Yotam asked for (his words, condensed, each mapped to a section)

| # | Ask | Where |
|---|---|---|
| A1 | Full Hebrew and English for the template (UI) text; any one piece of content may be in only one language; translation later, not now | §6 |
| A2 | A public view and an admin view where he adds and edits all content | §7, §8 |
| A3 | Designed in Google Stitch; two main scenes with slightly different colours | §4, §5 |
| A4 | Developer scene: AI enablement and its purpose, clients can get in touch, also "developer who designs and builds websites" | §3.2 |
| A5 | A CV in a friendly layout | §3.2 |
| A6 | Projects and links, especially AI-enablement ones (academic-writer, learn-toolkit and similar plugins) | §3.2 |
| A7 | A section on the Jewish philosophy website he built, and anything he builds later | §3.2 (Projects, "Websites" group) |
| A8 | A short developer blog on how and why he works: flows, Claude + Codex, shareable with friends. Static, no comments | §3.2, §9 |
| A9 | Philosopher scene: academic work and thinking; a blog where readers can comment; articles (only on this side); YouTube later, not now | §3.3, §9 |
| A10 | Links to his articles ("a login like a links to my articles": read as links out; asked, §13 Q5) | §3.3 |
| A11 | Both scenes share one basic layout; the home heroes differ (different photos); blog structure the same | §4.2 |
| A12 | A toggle visitors can always click, with a very nice animation turning between philosopher and developer, showing both words | §5 |
| A13 | Lots of animation, several animation platforms, very interactive, but friendly, accessible and inviting | §5, §10 |
| A14 | Maybe videos; Gemini for generated images | §11 |
| A15 | Deep thinking about the design system, grounded in Trove; use Stitch | §4, §12 |
| A16 | Dark theme for both scenes | §4.3 |
| A17 | Start on the Vercel free tier, maybe with the Vercel plugin | §2 (blocker), §12 |

## 2. Blocker: Vercel's free tier forbids a client-facing site

Vercel's fair-use guidelines (last updated 2026-09-14) say: "Hobby teams are restricted to non-commercial personal use
only. All commercial usage of the platform requires either a Pro or Enterprise plan." The listed commercial uses
include "Advertising the sale of a product or service" (https://vercel.com/docs/limits/fair-use-guidelines, read
2026-10-21). A developer scene that invites clients to hire Yotam is advertising a service.

Options (asked as Q1):
- (a) Vercel Pro, $20/month per seat. Everything in this spec works as written, but it breaks the $0 budget default.
- (b) Vercel Hobby with no client offer: the contact block becomes a plain "say hello". This loses A4.
- (c) Another host: Cloudflare Workers or Pages (free plan, commercial use allowed), or Netlify. Next.js on
  Cloudflare works through the OpenNext adapter. Expect more setup and a few Next.js features that behave
  differently. Choose this if the $20/month matters more than Vercel's polish.

**Budget is up to $5/month (Yotam, 2026-10-21), which rules out Vercel Pro. Plan for Cloudflare** unless he answers
the host question otherwise. The code stays host-neutral. The app must run on both
Vercel and Cloudflare (through the OpenNext adapter), with no host-only services: no Vercel Blob, KV, Edge Config or
Vercel-only image optimisation. Media lives in the repo or in an S3-compatible bucket; the database is Neon (plain
Postgres); auth is Auth.js. Every free tier used must allow commercial use. Cloudflare's limits and pricing pages show no
non-commercial restriction (checked 2026-10-21; the Self-Serve Subscription Agreement was not read), so Cloudflare
free is the $0 candidate that keeps the client offer, and Vercel Hobby is only viable without it.
**Risk on Cloudflare free:** Workers Free allows 10ms of CPU per invocation and 100,000 requests a day; static
assets are free and unlimited (developers.cloudflare.com/workers/platform/pricing). Public pages are static, so
they are fine. Server routes (admin, comments, auth) must be measured in the prototype against the 10ms limit; if
they exceed it, the fallback is the $5/month Workers Paid plan, which is inside the budget.

## 3. Information architecture

### 3.1 Routes
Locale-prefixed: `/en/...` and `/he/...` (§6). `/` redirects to the visitor's language from `Accept-Language`, with
English as the fallback. The two scenes are path segments: `dev` and `phil`.

```
/[locale]                      home: the two doors, then a mixed "latest" strip from both scenes
/[locale]/dev                  developer home (hero, offer, selected projects, latest posts, contact)
/[locale]/dev/work-with-me     AI-enablement offer and contact form
/[locale]/dev/cv               CV
/[locale]/dev/projects         projects, grouped: AI enablement · Websites · Tools
/[locale]/dev/projects/[slug]
/[locale]/dev/blog             "how I work" posts (static, no comments)
/[locale]/dev/blog/[slug]
/[locale]/phil                 philosopher home (hero, current questions, latest posts and articles)
/[locale]/phil/blog            philosophy blog (comments on)
/[locale]/phil/blog/[slug]
/[locale]/phil/articles        articles: own pages and links out to published ones
/[locale]/phil/articles/[slug]
/[locale]/phil/study           what he is studying now (Bar-Ilan topics; no drafts)
/[locale]/about                one page, both sides, the photo
/[locale]/now                  a /now page (Sivers pattern, web.md §1), optional in phase 1
/rss/[locale]/[scene].xml      one feed per scene and language
/admin                         admin (§7), never locale-prefixed, noindex
```

The toggle (§5) maps each page to its twin: `dev` ↔ `phil`, `dev/blog` ↔ `phil/blog`, `dev/projects` ↔
`phil/articles`, `dev/cv` ↔ `phil/study`. A page with no twin goes to the other scene's home.

### 3.2 Developer scene (audience: clients and peers)
- **Hero:** photo (Yotam supplies it), one positioning line, and two calls to action: "Work with me" and "See how I
  work".
- **AI enablement, purpose and offer** (`work-with-me`): who it is for (researchers, lecturers, small teams), two or
  three named engagements, what a client gets, how it starts, then the contact form plus email. This follows the
  consultant pattern in web.md §1 and avoids the "no visible offer" gap seen on some consultant sites. The wording
  is Yotam's to approve. Trove gives the evidence (public plugins for non-technical researchers, PL p.26) but no
  offer text and no prices.
- **Build for you:** a short block saying he also designs and builds websites, linking to the Websites group.
- **CV:** a vertical timeline. Each entry has a role, a place, dates, two lines of narrative and tags. It is
  generated from structured data, so the page, a print stylesheet, a PDF download and JSON-LD `Person` all come from
  one source. A skills cloud is grouped by what was shipped (stack facts: JSR p.23, PL p.26, PL p.55). **Trove has
  almost no CV history** (trove-content.md §A), so Yotam supplies roles, dates and education (Q8). No job title is
  published until he confirms it (BIU p.4 shows a disputed title).
- **Projects:** cards with name, one line, tags, links (code, guide, live site), and an optional animated preview
  (a short loop or a screenshot). Groups:
  - AI enablement: academic-writer, learn-toolkit, agentic-label-engineering, Dvar Torah plugin, hebrew-book-producer,
    video-studio (the plugin only).
  - Websites: the Jewish philosophy site, religousphilosophy.com (A7), and this site. New sites are added from the admin.
  - Tools: maagarim-reader (pending Q9), anki.
  Public links only. A repo that returns 404 to an anonymous request gets no link (checked at build, §12).
- **Blog, "how I work":** static MDX posts with date, reading time, tags and an "updated" date, and no comments.
  Ten candidate posts with their Trove sources are in trove-content.md §D. The first three to write:
  1. *Claude writes, Codex reviews* (WoW p.2, p.10, p.12).
  2. *A trial with hidden tests settled what months of tuning could not*: retiring /work and ALE, 1.1-2.8x less
     time and 1.6-2.6x less cost (WoW p.31; PJ p.262).
  3. *Deterministic gates over LLM judgement* (WoW p.12, p.19).
  Each post can embed a **flow diagram** (a small animated SVG of the steps, §10), which is the "show the flows" ask.
- **Contact:** a form (name, email, what you need, optional organisation) plus his email, yotamfromm123@gmail.com
  (Yotam, 2026-10-21), shown obfuscated against scrapers. The HTML holds no plain address: JS assembles it
  from parts into a `mailto:` on load, and a `<noscript>` shows "yotamfromm123 [at] gmail [dot] com". The address
  never appears in RSS or JSON-LD.
- **Employer line:** "Senior Software Engineer at Sefaria" (Yotam, 2026-10-21), with a link to Sefaria's public
  GitHub. No Sefaria-internal detail.

### 3.3 Philosopher scene (audience: people who care what he thinks)
- **Hero:** a different photo and one line about the questions he works on.
- **Current questions:** topic cards, topics only with no status and no drafts. The five topics from the spike carry
  over (sources.md `phil-research`).
- **Articles:** their own section, hosted on the site, styled differently from the blog, and with **no comments**
  (Yotam, 2026-10-21, as the manager read his answer; the mockups show it so he can confirm). An article page reads
  like a paper: a title block with author, date and "last revised", an abstract, numbered sections, real footnotes
  (side notes on desktop, the margin idea from the spike), a bibliography, and a "cite this" box. An optional "also
  published at" link covers articles printed elsewhere. Only work Yotam approves goes here; unpublished work stays off
  (trove-content.md §E).
- **Blog:** the same structure and component as the developer blog (A11), plus **comments** (§9).
- **Study:** the Bar-Ilan course topics from the spike's `phil-study`, kept by year.
- **YouTube:** not now. The content model reserves a `video` field on posts so it can be added without a migration.

### 3.4 Shared
- Header: name, scene toggle (§5), language switch (a real link to the twin page in the other locale, labelled
  "עברית" and "English"), light/dark switch, and a menu with the current scene's sections.
- Footer: links to both scenes, RSS, privacy page, the "no tracking" statement if analytics stays off (Q7).
- `about`: one page that tells both sides, with the photo.

## 4. Design system

### 4.1 Process (Stitch, grounded in the Stitch book)
1. **`DESIGN.md` is the contract.** It lives at the repo root, is version-controlled, and uses the nine-part shape
   from Awesome p.2. A first draft is in the repo now (`DESIGN.md`). Claude never invents a token outside it
   (Stitch p.6).
2. Generate the screens in Stitch from `DESIGN.md` (§4.4 lists them), both scenes in light and dark, with phone
   width first (UI/UX p.13). Budget: 350 standard generations a month (Stitch p.6).
3. Treat Stitch output as a **visual spec, not production code**. Extract tokens into CSS variables and validate
   every numeric value against `DESIGN.md` (Stitch pp.6, 9, 20). Use the HTML/Tailwind export and avoid the beta
   React export (Stitch p.6).
4. Build stateless components first. Keep state (auth, comments) in containers (Stitch p.9).
5. Visual regression baselines from the approved screens: under 0.1% pixel diff for cosmetic changes, under 1% for
   layout changes (Stitch p.13).

**Stitch output gate:** Stitch often returns an illustration instead of a page. Accept a screen only if it is at least
2000 px wide and taller than it is wide.

**Stitch access:** Yotam said "Just use the existing key" (2026-10-21). He adds Stitch to this project himself (one command, §13).

### 4.2 One layout, two scenes (A3, A11)
Both scenes use the same grid, components and type scale. A scene changes only: the hue of its accent and tinted
greys, the hero photo, the display face for headings (philosopher), and the home-page section order. This is
"slightly different colours", and it keeps the toggle animation cheap: one set of tokens moves, the layout stays.

- **Developer:** cool teal-blue, OKLCH hue about 210. Grey chroma 5-8% toward that hue. Rubik for headings.
- **Philosopher:** ink indigo with a warm gold highlight, hue about 285 with gold near 80. Grey chroma 4-6%.
  Frank Ruhl Libre for headings.
- The spike's parchment, serif and oxblood look is dropped. UI/UX p.5 calls that "cream / serif / terracotta"
  cluster a default to refuse unless the brief asks for it, and Yotam asked for friendly and inviting.

### 4.3 Light and dark for both (A16)
`data-theme` (light|dark) × `data-scene` (dev|phil) on `<html>`. The theme sets role tokens; the scene overrides
hue and accent only (trove-design.md, skeleton). Dark is designed, not inverted. Surfaces get lighter as they rise,
there is no `#000`, and body text goes one weight up with slightly more leading (UI/UX pp.4-5). Contrast: text 4.5:1,
UI components and focus rings 3:1, checked in all four scene and theme pairs (UI/UX p.14). The default theme follows
the system. A manual choice is saved in a `theme` cookie and applied by a tiny inline script in `<head>` before first
paint, so there is no flash and public pages stay static. (A server-side cookie read would make every page dynamic.)
The accepted gap: with JS off, a saved override is ignored and the system theme applies. Shown in the skeleton
(`prototype/skeleton`).

### 4.4 Screens to design in Stitch
For each scene, in light and dark, at phone and desktop width: home (with the door split), scene home, blog index,
post (developer post with a flow diagram; philosopher post with comments), articles index, CV, projects, work-with-me
with the form, about. Also: the toggle mid-animation (three frames), the language switch in Hebrew, the admin
dashboard, and the comment moderation queue. That makes 9 public screens × 2 scenes × 2 themes, phone-first,
desktop for the key four, plus 4 utility screens: about 60 generations.

### 4.5 Type and Hebrew
Two typefaces in total, the most UI/UX p.4 allows: **Rubik** (friendly, rounded, Hebrew and Latin; body and UI)
and **Frank Ruhl Libre** (Hebrew and Latin serif; philosopher headings and long-form article text). Both are OFL
and self-hosted through `next/font`, subset to Hebrew and Latin, so there is no request to Google (web.md §4).
Code uses the system monospace stack, Latin only. Hebrew line-height and size need testing on rendered pages,
because the books don't cover them (trove-design.md, Gaps). The type scale is from UI/UX p.4 (12-72px, 5-7 sizes,
35em measure).

## 5. The scene toggle (A12, A13)
- **What the visitor sees:** a pill in the header with both words, "developer · philosopher" (in Hebrew,
  "מפתח · פילוסוף"). The active word is solid and the other is outlined. Clicking:
  1. The active highlight slides to the other word (a Motion `layoutId` shared element).
  2. The words swap with a mask wipe in reading direction, right-to-left in Hebrew. Morphing letters across scripts
     makes no sense (web.md §5).
  3. The page changes scene through the **View Transitions API**: tokens cross-fade, the hero photo crossfades
     with a slight scale, and content rises with the UI/UX p.10 values (enter 250ms with a 12px rise, stagger 60ms,
     capped at 400ms).
  4. The URL changes to the twin route (§3.1).
- **Fallbacks:** without View Transitions (Firefox cross-document support is not reported, web.md §5) it falls back
  to a fast token cross-fade. With `prefers-reduced-motion` the change is instant and only colour and opacity move.
  An on-page "reduce motion" switch sits in the footer.
- **Accessibility:** a real `<button>` with `aria-pressed`, a stable accessible name ("Switch to the philosopher
  side"), and a polite live region that announces the new scene. Focus stays on the toggle. Target size is at
  least 44px (UI/UX p.12). The toggle is never only a drag (WCAG 2.5.7).
- It works with JS off: the toggle is a link to the twin route.

## 6. Bilingual (A1)
- **Template text** (every UI string: nav, buttons, form labels, dates, empty states) exists in Hebrew and English,
  through `next-intl` message files. The build fails if a key is missing in either file.
- **Content** carries one `lang` field (he or en). A listing in one locale shows items in both languages. An item in
  the other language gets a small language chip and its own `lang` and `dir`, so a Hebrew post on the English site
  still renders RTL. The page shell follows the locale. There is no machine translation. A `translationOf` field is
  reserved for later.
- RTL is done properly: `dir` and `lang` on `<html>`, logical CSS properties only (a lint rule bans `left` and
  `right` margins and paddings), mixed runs wrapped in `<bdi>`, arrows mirrored but logos and numerals not,
  `Intl.DateTimeFormat` per locale, and labels allowed to grow 30-50% (UI/UX p.13; Vercel p.4).
- Each page carries `hreflang` alternates. Hebrew is tested in the editor and on rendered pages before the editor
  choice is final (web.md §2: no CMS documents RTL editing).

## 7. Admin view (A2): access control spelled out
- **Who:** exactly one admin, Yotam, signing in with GitHub (Yotam, 2026-10-21). Access is an allowlist of one
  immutable GitHub user id, kept in a server environment variable. Not a username (usernames can change), not an
  email domain, not "anyone with repo access".
- **Sign-in:** Auth.js with GitHub OAuth. Every request under `/admin` and every admin API route checks the session
  user id against the allowlist on the server. Middleware alone is not enough: each route handler checks again. A
  failure returns the same 404 as a missing page, so the admin is not discoverable.
- **Session:** a `__Host-` cookie, `Secure; HttpOnly; SameSite=Strict`, idle and absolute timeouts, invalidated on
  the server at logout, regenerated at login (Security pp.5-6). GitHub's own two-factor login protects the account.
  The site stores no password.
- **What the admin edits:** every content type in §8 (create, edit, publish, unpublish, delete), media uploads, the CV
  data, projects, the offer text, and comment removal (§9).
- **How content is stored:** see the decision in §12-D. Recommended: **Keystatic in GitHub mode**, mounted at
  `/admin/content`. Content is MDX and JSON in the repo, so every save is a commit and a deploy, and history and
  rollback come from git. Keystatic's own gate is "has write access to the repo", so the allowlist check above sits
  in front of it as a second gate. Comment moderation is a small custom page at `/admin/comments` (Keystatic
  doesn't do comments).
- **Isolation:** admin routes are excluded from static export, marked `noindex`, never cached, and kept out of
  the sitemap. The admin bundle never loads on public pages.

## 8. Content model
| Type | Fields (all have `lang`, `status: draft|published`, `publishedAt`, `updatedAt`, `slug`) | Scene |
|---|---|---|
| `post` | title, summary, body (MDX), tags, `scene: dev|phil`, `comments: on|off` (forced off for dev), `video?`, `flowDiagram?` | both |
| `article` | title, abstract, body (MDX with footnotes), bibliography, alsoPublishedAt?, revisionStatus? (revised, final), lastRevised?; comments always off | phil |
| `project` | name, oneLine, body?, `group: enablement|websites|tools`, links[] (code, guide, live), tags, preview? (image or loop) | dev |
| `cvEntry` | role, org, start, end?, narrative, tags | dev |
| `offer` | title, forWhom, outcome, howItStarts, order | dev |
| `studyItem` | titleEn, titleHe, year | phil |
| `page` | about, now, privacy | shared |
| `comment` (database, not repo) | postSlug, authorName, authorId (provider sub), body (plain text, max 2,000 characters), status (visible, removed), removedReason?, createdAt, ip-hash (rate limiting only, deleted after 30 days) | phil |

Draft content never renders publicly. The safety gate (§12-H) runs over published content at build time.

## 9. Blogs and comments (A8, A9)
- **Same component** for both blogs: index, post, tags, RSS (A11). The difference is `scene` plus the comments flag.
- **Developer blog:** comments off by type. A "share" row (copy link, plus native share where supported) makes posts
  easy to send to friends, which was Yotam's stated reason for the blog.
- **Philosopher blog comments.** Recommendation, pending Q4:
  - Readers sign in with Google or an email magic link (Auth.js, the same library as the admin but a separate role).
    Readers of philosophy are not developers, so Giscus, which needs a GitHub account, is ruled out (web.md §3).
  - **Post-moderated** (Yotam: "Sign-in required, shown at once, I can remove"). A comment appears as soon as it
    is posted. The admin has a comments page with a **remove** action (soft delete, with a reason) and a list of the
    newest comments. Yotam gets an email per new comment through a transactional mail service (Resend has a free
    tier and he already uses it, JSR p.23).
  - Comments are plain text, escaped by React, with links shown as text unless they are http, https or mailto, and
    `rel="nofollow ugc"` (Security p.4).
  - Abuse controls: a CSRF token plus SameSite cookies (Security p.10), schema validation with an explicit field
    allowlist (Security p.8), a rate limit of 3 comments per 10 minutes per user and per IP hash, a **link limit of
    2 links per comment** (more is rejected with a clear message), a honeypot field, a 2,000-character cap, and a
    block on a reader removed twice. Because comments show at once, these limits are the spam defence. No CAPTCHA puzzle (WCAG 3.3.8). Cloudflare Turnstile is held in reserve if spam
    appears.
  - Privacy: the privacy page lists what is stored, who processes it (the sign-in provider, the database host) and
    how long it is kept. A reader can delete their own comments.
  - Store: a small Postgres, Neon free tier (1 GB, scales to zero, web.md §2). The first comment after a quiet spell
    has a cold-start delay, which is acceptable for comments.
  - Alternative: Hyvor Talk at about €5 a month (less code, but a third-party script the CSP must allow, and it
    uses the whole budget).

## 10. Animation and interaction (A13)
Several tools, each with one job, so the bundle stays small (web.md §5):
| Tool | Job | Why |
|---|---|---|
| **Motion** (motion.dev) | the toggle's shared-element slide, component enter and exit, card hover, the post flow diagrams stepping through | React-native; `MotionConfig reducedMotion="user"` is built in (web.md §5) |
| **View Transitions API** | the scene change and page-to-page navigation | native and zero-JS where supported; progressive enhancement |
| **GSAP + SplitText** (now free, licence to be confirmed at gsap.com before use) | the two hero lines on the home doors, one scroll-linked reveal per scene home | its timelines suit choreographed hero text; SplitText has screen-reader handling (web.md §5) |
| **Rive** (optional, phase 4) | one small interactive illustration per hero, e.g. a quill that turns into a cursor | live interactive vector; add only if the photo heroes feel static |
| **Remotion** | the short videos (§11) | React, free for individuals, the right choice for Hebrew text on screen (Video pp.217, 219) |

Rules for all of them: animate only `transform` and `opacity`; use the UI/UX p.10 durations (hover 180ms, enter 250ms,
exit 150ms, no bounce); never `transition: all`; offer pause for anything that moves longer than 5s (WCAG 2.2.2); keep
reduced motion as its own designed state, not an afterthought; load animation JavaScript after first paint (under
50KB gzipped on public pages, GSAP only on the two home pages); LCP at or under 2.5s and CLS under 0.1 (Vercel p.4).

## 11. Media: photos, generated images, videos (A14)
- **Photos:** Yotam supplies them, one per hero plus the about page ("I will provide it later"). Until then the
  heroes have an abstract placeholder in the scene hue, with no generated likeness of him.
- **Generated images (Gemini): approved** (Yotam, 2026-10-21) for images only, from his personal Google account,
  through the key in the `GEMINI_API_KEY` environment variable. The key is never printed, logged or committed. Generate
  only abstract scene art (textures, post covers, hero backgrounds), never a picture of a real person, and record each
  prompt, model, date and output file in a media ledger (`content/media.json`). Generated images pass the same
  review as any asset before publishing.
- **Videos (later phase):** two 10-15s Remotion loops, one per scene, for the heroes, as muted MP4 and WebM with a
  poster frame and pause control. Hebrew text goes in its own `dir="rtl"` node (Video p.219). Verify with ffprobe and
  stills from the final file (Video p.218). Cost: $0 with Remotion (Video p.217).

## 12. Architecture decisions (options and a recommendation each)
| ID | Decision | Options | Recommendation |
|---|---|---|---|
| D-A | Framework | Next.js 16 App Router + next-intl · Astro + i18n routing | **Next.js**: admin, auth and comments live in one app; Yotam already ships Next 16 and React 19 (JSR p.23). Public pages are statically rendered. It runs on Cloudflare through OpenNext; an Astro fallback stays open if OpenNext blocks a feature. |
| D-B | Host | Vercel Pro · Vercel Hobby (no offer) · Cloudflare | **Cloudflare** (free, Workers Paid $5 fallback), within the $5/month budget; final host still Q1 |
| D-C | Styling | Tailwind 4 with CSS-variable tokens · plain CSS modules | **Tailwind 4**: Stitch exports Tailwind (Stitch p.6); tokens from `DESIGN.md` become theme variables |
| D-D | Content and admin | Keystatic (git) · Sanity (hosted) · Payload + Neon · custom | **Keystatic** plus the allowlist gate; content stays in the repo with low lock-in. Payload is next if instant publish without a deploy becomes important |
| D-E | Comments | custom on Neon · Hyvor · Cusdis · Giscus | **Custom on Neon**, sign-in required, shown at once, admin can remove (decided) |
| D-F | Auth | Auth.js (GitHub for admin; Google and email for readers) · Clerk · Supabase Auth | **Auth.js**: no extra vendor, and both roles in one place |
| D-G | Analytics | none · Vercel Web Analytics (cookie-free, web.md §6) · Plausible | **None at launch** (Q7); Vercel Web Analytics if he wants numbers |
| D-H | Safety gate | the existing `scripts/safety-check.sh` plus tests | **Reuse** over published content and built output, plus a public-link check (anonymous HTTP 200), in CI before deploy |
| D-I | Security headers | CSP with nonces (needs dynamic rendering) · CSP with hashes (static) | Public pages are static, so **hash-based CSP** for public pages and a nonce CSP for `/admin`. Ship Report-Only first, then enforce (Security p.13). Also HSTS, `frame-ancestors 'none'`, Referrer-Policy and Permissions-Policy |
| D-J | Vercel plugin | install now · install at build time | **At build time, with Yotam's go-ahead.** An official `vercel/vercel-plugin` exists (web.md §6) but was not inspected. No install in this phase |
| D-K | Tests | Playwright e2e plus visual regression, axe-core, Vitest | All three. A suite must collect more than 0 tests. Visual baselines from the Stitch screens |

Prototype findings (2026-10-21, `prototype/skeleton`, Next 16.4.2 + next-intl 4.14.9): 30 static pages in two
locales, `lang` and `dir` correct, a message-key check fails the build on a missing key. **Cloudflare spike, local only
(2026-10-21):** with @opennextjs/cloudflare 1.20.12 and wrangler 4.151.3 in `wrangler dev`, and no account or deploy,
the skeleton works with no code change. `/` redirects 307 to /he or /en by Accept-Language, all 22 stub routes return
200, and `/he/phil` renders `lang="he" dir="rtl"`. Caveats: OpenNext warns that Node.js middleware on Cloudflare
is *experimental and not officially maintained*. The gzip upload is 1.64 MiB, with static assets included, under the
Workers Free 3 MiB limit. CPU time per request cannot be measured locally, so the 10ms free-plan limit still needs
one real deployed check. No cache or ISR store (R2) is set up yet. If the experimental middleware is a concern, the
fallback is a static `/` page that redirects by `navigator.language` plus static locale routes, with no proxy. `npm audit` reports 5 high-severity issues
in the scaffold's dependency tree, to triage in the real build.

Open findings carried from the spike's review (for the v2 gate): parse resources properly instead of grepping them,
check the screenshot server's port ownership and Chrome exit status, and print the category of a secrets hit
without printing the value.

## 13. Questions: answered and open
Answered by Yotam, 2026-10-21 (through the manager):
- Email: yotamfromm123@gmail.com, shown obfuscated (§3.2).
- Stitch: use the existing key (§4.1; needs his one command below).
- Gemini: yes, images only, personal Google account, key from the environment (§11).
- Admin: only him, GitHub sign-in (§7).
- Comments: sign-in required, shown at once, he can remove (§9).
- Articles: hosted, styled unlike the blog, no comments (§3.3); to confirm on the mockups.
- Budget: up to $5/month, so Cloudflare (§2).
- Sefaria: "Senior Software Engineer" (§3.2).

Still open:
1. **Q1 Host:** Cloudflare is the plan at $5/month. Does he want anything else? [default: Cloudflare]
2. **Q8 CV:** roles, organisations, dates, education and titles. Trove has almost none. [default: the CV page waits]
3. **Q9 Third-party projects:** may maagarim-reader and the students-ai channel appear? [default: hidden]
4. **Spec approval** before the big build.

His one command to enable Stitch here (he types it, so the key is never seen by Claude):
`! cd ~/dev/yotam-site && claude mcp add stitch --scope project --transport http <Stitch MCP URL> --header "X-Goog-Api-Key: <his key>"`.
The URL comes from Stitch's MCP setup page (base `https://stitch.googleapis.com`). The resulting `.mcp.json` holds
the key, so it is git-ignored before anything is committed.

## 14. Phases and acceptance (for the build plan that follows approval)
| Phase | Scope | Done when |
|---|---|---|
| P0 Design | `DESIGN.md` approved; Stitch screens (§4.4) generated and approved by Yotam | screens in `design/stitch/`, every token in them matches `DESIGN.md` (a script compares them) |
| P1 Public site | both scenes, both locales, all public pages from §3 with real content, the toggle, light and dark, RSS | Playwright passes in 4 scene/theme pairs × 2 locales × phone and desktop; axe finds 0 serious issues; the safety gate is clean; every claim is in `sources.md` |
| P2 Admin | Keystatic behind the allowlist; content editing in Hebrew and English | an e2e test shows a non-allowlisted GitHub user gets 404 on every `/admin` route and API; Hebrew typed in the editor round-trips RTL |
| P3 Comments | reader sign-in, pre-moderation queue, email notice, rate limits | e2e: a pending comment is invisible publicly; an approved one renders escaped; the rate limit triggers; deleting your own comment works |
| P4 Media | photos, Remotion loops, optional Rive and generated art | videos pass ffprobe checks; reduced motion stops them; LCP at or under 2.5s on the home page |
| Deploy | after Yotam's go-ahead | a deploy plan with host, domain, cost and rollback, as in the spike's `deploy-plan.md` |
