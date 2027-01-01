# DESIGN.md v1: "Hold both" (yotam-site v3)

This file is the contract. **v0** was written 2026-10-22 before Stitch. **v1** (2026-10-23, Phase 1 Task 4) records
the picks per surface and reconciles the token table with the picked Stitch screens. Nothing in the build may use a
colour, face, size or duration that this file does not define. Stitch output is a spec and is checked against these
numbers, because Stitch drifts. Source: `../plans/2026-10-22-site-v3-design.md`.

The `css` block at the end is the single source of tokens. `web/DESIGN.md` carries a byte-identical copy (the token
gate `web/scripts/check-tokens.mjs` reads the first `css` fence of `web/DESIGN.md`), and `web/src/styles/tokens.css`
opens with it byte for byte. Change a value here first, then copy the block to both places.

## Story
טוֹב אֲשֶׁר תֶּאֱחֹז בָּזֶה וְגַם מִזֶּה אַל תַּנַּח אֶת יָדֶךָ כִּי יְרֵא אֱלֹהִים יֵצֵא אֶת כֻּלָּם. (קהלת ז, יח)
Yotam holds code and old texts. Each makes the other more careful. The site is the evidence, not a claim about it.
**Memory test:** a visitor remembers "a verse in the middle, and an agent checking its source in the margin".

## One desk, three seats (2026-12-23)
The home hero shows the two characters at one desk. Every mode opens at its own seat at that desk, cut from the same
drawing, and hands over at once to what was written there. This section overrides the older picks below where they differ.
- **The opener (`components/scene/SceneHead.tsx`, `scene.css`)** is one component for the three mode homes and, short, for
  their index, series, category and tag pages. The picture is a crop of existing art (`scripts/images/seats.mjs`), never a
  new image. Its wall dissolves into the band's ground with a mask, so no picture edge shows; no glow, no frame.
- **Three compositions.** Philosopher: the lamp's seat at the inline end on the rose cloth (`--band`). יחד: both characters
  in the middle, the lamp's side (`--seat-lamp`) with the title at the start, the night's side (`--seat-night`) with the
  newest post at the end. Developer: the night seat at the inline end on `--seat-night`, with the one contact button.
- **The opener carries the newest piece**, and the page does not repeat it below. No page with an opener or a
  short head shows an inline guide hint: the head already shows the character.
- **Size:** at least `--seat-h` on a home (about two thirds of a laptop screen, so the next section shows), `--seat-h-index`
  on an index. Under 64rem the picture stands above the words (`--seat-pic`, `--seat-pic-index`).
- **The home:** the hero, then one section per mode (its character, its name, one line, one description, the way in and its
  three newest pieces), then the newsletter. Each mode is told once.
- **One card recipe**, uniform inside a grid: the cover, type and date, title, two lines. No coloured stripe on any edge.
- **No half-empty row.** A short block shares its row: topics or series beside the newsletter, one or two series as wide
  cards, the newsletter in the last row of the project board, the reason for "How I work" as the first cell of its board.
- **Long indexes** open with 12 cards and a "show more" button; without script every card shows.
- **The card date** is the day the piece was created, the day the lists are ordered by; an estimate shows month and year.
- **The sort control** sits above a section, category or mode tag index with more than one item: a "sort" label and
  native radios in one pill row (`--r-control` on `--surface` with `--shadow-soft`, the chosen one filled `--accent`),
  targets `--tap`, one line on a phone. Newest, oldest, most read (once an item of the list has a view). Without script there is none.
  Cards that move do not replay the entrance.

## Picks per surface (v1)
The lead picked these while Yotam was away (he asked for the whole site built overnight). He may swap any of them.

| Surface | Pick | Screens (`design/stitch/`) |
|---|---|---|
| Home `/` | **A, "Hold both"**: the daf. The verse sits in the centre column; a recorded agent run checks its citation in the inline-start margin (the right, in RTL); Rashi-script commentary sits in the inline-end margin (the left). Then who (name, one line, portrait placeholder), then the doors, then the one newsletter, then the footer (r2: no epigraph in the footer). **r3 supersedes the daf and the doors:** the hero is "מי אני? מה אני עושה?" between two 4:5 photos of Yotam after a humorous treatment (philosopher on the right, developer on the left; a marked placeholder frame until each photo exists), Ecclesiastes 7:18 below (R4); then ONE door rectangle holding philosopher, יחד and developer side by side, joined by one gradient, the third under the pointer widening (R5). **r4 supersedes r3's hero and doors (H4-1..H4-13):** Ecclesiastes 7:18 first, then the two final images bigger, side by side (philosopher on the start side, developer on the end side), each with a soft glow in its mode's colours; no question and no answer; the door rectangle joined directly under the images, and the doors drive them (see Motion). | `home-a-light.png`, `home-a-dark.png` |
| Developer home | **B, the IDE workbench** for the first viewport (an agent run as a recorded terminal, a diff view, the verified mark), with **A's** project-story rows (problem → what I built → what changed) and A's unnumbered practices below. Dark uses **A-dark's** palette. | `dev-b-light.png`, `dev-a-light.png`, `dev-a-dark.png` |
| יחד | No full screen came back from Stitch (only a thumbnail), so this section's scene rules govern: warm paper with terminal islands, rose and teal together, binding thread as the seam. | (`between-light.thumb.jpg`, from before the R3 rename, reference only) |
| Philosopher | **A, "newest first, committed rose"**. The r2 screens were never retrieved (only landscape thumbnails), so this file and the Philosopher door of home A govern: a rose band carries the newest piece, then recent posts and articles time-ordered with type marked, then interests (categories, series), then subscribe. | (`phil-a-dark-thumb.jpg`, reference only) |
| Post / article | No article screen came back, so this file governs: title → image → abstract → body (≤ 40rem) → margins at ≥ 80rem → comments → next to read → subscribe. The article head sits on the rose band. | (`article-light.hero-illustration.png`, reference only) |
| Admin | Restrained, no Stitch screen: neutral plus one blue. | none |

### Stitch drift, reconciled
Sampled from the picked PNGs (pixel counts, 2026-10-23). Kept where it held DESIGN.md's numbers, adopted where the
pick showed a better value, rejected where it broke a floor or a ban.
- **Kept, matches v0:** paper `#FAF6EE`, sepia ink `#2A211B`, rose `#C0545D`, binding `#7A1F2B`, terminal `#10161D`,
  dev paper `#F5F6F2`, dev surface `#FFFFFF`, dark terminal `#0A0F14`.
- **Adopted from the picks:** home dark ground `#191210` and surface `#251E1C` (home-a-dark; v0 had `#1C1513` /
  `#271D1A`, which stay for the Philosopher dark scene); developer dark ground `#0F1419` and surface `#1B2025`
  (dev-a-dark, the named dark palette; v0 had `#0E1318` / `#151C24`); home light surface `#F4ECE1` (home-a-light's
  who-band); home dark accent gold `#D3AE62` (the dark pick sets the name and the door links in thread gold).
- **Rejected, contrast:** Stitch set small white text on `#C0545D` (4.499:1, under AA) and used `#C0545D` and
  `#1E8A73` as body-size text on paper (4.17:1 and 3.92:1). v1 keeps both hues for marks, rules and graphics
  (`--mark`, ≥ 3:1) and adds text-safe partners: rose `#AC3F48` (5.5:1 on paper; white on it 5.9:1) as the
  Philosopher and together `--accent` and `--band`, and teal `#176E5B` (5.6:1) as the Developer `--accent` and `--ok`.
  Light amber `#C98318` (2.9:1) became `#A86B0F` for graphics on paper; `#F0B45A` stays the prompt colour on terminals.
  Binding thread `#B08A3E` (2.9:1 on paper) became `#9C7A33` in light; `#D3AE62` stays in dark.
- **Rejected, bans and invented facts:** every English eyebrow or kicker (`[VERIFIED_PROOFS]`, `ACTIVE_NODE`,
  `NODE: VERIFIED`, `THE THREE DOORS`, `Production System`, `TRACTATE / ESSAYS`, `state: active-hover`,
  `HALAKHIC_COHERENCE_OK`, `RTL ROOT`, `agent-ready`); every invented number (`99.4%`, `100%`, `14 hours → 8 minutes`,
  `168 tests`, `nodes: 84 | edges: 142`, `PID: 8842`, `review-time: 142ms`, `31/31`, `15/15`, commit hashes as
  decoration); model names (`claude-3-7-sonnet`, `Claude 3.7 Sonnet`); the blinking block cursor; the dashed
  grid-paper corners; nested cards (the who-band inside a card inside the page, the door cards holding terminal
  cards); the double-offset drop shadow on the newsletter box; `[tag]` brackets as decoration; numbered `01/02/03`
  steps without a real sequence. Terminal transcripts show only Yotam's real tools (academic-writer, verify-citation
  style) and carry **דוגמה** until they are real recorded output.
- **Rejected, type:** Stitch substituted Source Serif 4, EB Garamond and Source Sans 3 for the requested faces.
  v1 uses the faces below only.

## Language and direction
- Hebrew: `<html lang="he" dir="rtl">` on the home, together and philosopher. The first scan point is the top right.
- **The developer section is English** (r12): `<html lang="en" dir="ltr" data-mode="developer">`, with English chrome, copy and
  content. A Hebrew run inside it (a Hebrew quote, a tag, an item that stays Hebrew) takes its own direction (`lang="he"
  dir="rtl"` on the item, `dir="auto"` on English-body blocks); a page never mixes the two in one line of chrome.
- Logical CSS only (`inline-start/end`, `block-start/end`). Latin strings (commands, code) sit in `dir="ltr"` islands.
- Never "phil" in copy. Mode names in copy: **Developer** (in English, on Hebrew pages too; r13) / **יחד** / **פילוסוף** (URLs `/developer`, `/together`,
  `/philosopher`). The mode toggle has three segments, the middle one in the together scene.

## Scenes × themes (colour roles)
Five scenes (home, developer, together, philosopher, admin) × two themes define the same roles. v0's role names map
to v1's: `--paper` → `--bg`, `--ink` → `--text`, `--rule` (colour) → `--line`; `--rule` is now the 2px stroke width.

| Role | Job | Floor |
|---|---|---|
| `--bg` | page ground | |
| `--surface` | a raised area: endpaper band, door panel, form, toggle track | |
| `--raised` | one step above: inputs | |
| `--soft` | accent-tinted ground: chips, the abstract | |
| `--text` / `--muted` | body and headings / meta, hints, input borders | ≥ 4.5:1 on bg, surface, raised, soft |
| `--line` | hairlines between rows (decorative) | |
| `--accent` / `--on-accent` | links, primary button, the focus fill, the toggle thumb / text on it | both ≥ 4.5:1 |
| `--accent-2` | the second voice (teal in home and together, binding red in philosopher, indigo in developer) | ≥ 4.5:1 |
| `--ok` | the verified mark and its word | ≥ 4.5:1 |
| `--mark`, `--thread` | graphics only: rules, dots, the spine thread | ≥ 3:1 |
| `--band`, `--band-deep` / `--on-band` | the committed colour fields (rose band, binding band, terminal island) / text on them | ≥ 4.5:1 |
| `--sel` | text selection ground (text keeps `--text`) | text, muted, accent ≥ 4.5:1 on it |
| `--term-*` | terminal panel: ground, bar, ink, muted, ok, prompt, agent, add, del | every ink ≥ 4.5:1 on ground and bar |
| `--diff-*` | diff rows on light or dark surfaces | ink ≥ 4.5:1 on its row |

Every pair above was measured (WCAG relative luminance) before the block was frozen: 0 failures.

**Colour strategy:**
- **Philosopher, Committed:** the rose band (`--band` `#AC3F48`, edged in `--mark` `#C0545D`) and the binding band
  (`--band-deep` `#7A1F2B`) own 30-60% of the key surfaces (masthead band, newest-piece band, article head). Render
  the whole material range: cloth, binding thread, deep reds, endpapers. Not only cream.
- **Developer, its own register:** light workbench paper plus dark terminal panels; teal = verified, indigo = agent,
  amber = prompt (on terminals). Never near-black with a lone acid-green pop.
- **יחד, the meeting:** Developer-like structure (blog + series). Warm paper with dark terminal islands
  (`--band-deep` is the terminal); rose (`--accent`) and teal (`--accent-2`) used together; binding thread as the seam.
- **Home:** sepia on paper, binding red links; each mode's section on that mode's own ground.
- **Admin, Restrained:** neutral plus one blue.
- **One newsletter** for all content: one subscribe form everywhere.

## Type (Hebrew-first; Google Fonts via `next/font/google`)
Bodoni Moda is rejected. Banned on Experience surfaces: Inter, Space Grotesk, IBM Plex, Playfair.

| Role token | Face | Used for |
|---|---|---|
| `--font-display` | Frank Ruhl Libre 300-900 | the verse, home/together/philosopher headings, the name |
| `--font-serif-body` | Noto Serif Hebrew 400, `--step-long` 18px / `--lh-long` 1.6 | philosopher body |
| `--font-body` | Miriam Libre 400-700 | UI, developer headings and body, together body, admin |
| `--font-body-en` | Public Sans (variable, italic), Hebrew falls back to Miriam Libre | `--font-body` on the developer section (`html[data-mode="developer"]`): English UI, headings and body. Inter is banned and Miriam Libre has no italic, so the English pages get their own Latin face |
| `--font-mono` | JetBrains Mono (Latin), Hebrew falls back to Miriam Libre | real code and commands only |

Floors: Hebrew body ≥ 16px (`--step-0` 17px), line-height ≥ 1.5, measure 65-75ch (`--measure` 40rem). Dark type gets
`--track-dark` (+0.02em) and `--lh-*-dark` (+0.05 leading). Hebrew headings use `--track-none`. Mono only for real
code and commands. Seven sizes from a 17px base at ratio 1.2, plus `--step-long` (18px reading body), `--display`
and `--verse` (fluid).

## Layout
- Widths (r6 G9, G23): the page is fluid. `.container` has no max width; its inline padding is `max(--gutter, 2.5%)`, so
  the header, content and footer share one edge. The only width limits are the line length of running text and the
  card minimum: the reading column is about 52rem (`--measure` + 4 × `--sp-7`, set in reading.css and developer.css),
  and cards are at least 18.5rem wide (four across at 1440). The side columns (chapter nav, glosses, related) fill the rest. (`--container` 76rem is no longer applied.) The developer reading page (r12) is one centred block, the article plus its sidebar, so free space splits evenly on both sides; from 96rem (`--bp-2xl`) its article column grows to 60rem at `--step-2` and its sidebar to 21rem. Earlier: reading column `--measure` 40rem (≈ 70ch); margins (`--margin-w` 14rem) open at
  ≥ 80rem and hold commentary, glosses and the agent run.
- Spacing 4-96px scale (`--sp-1…9`). **Radius (r4 H4-10, overrides r2 P1's square philosopher side):** one
  rounded scale in every scene, so nothing reads as a hard rectangle. Small marks `--r-1` 8px; notes and notices
  `--r-2` 16px; fields `--r-input` 14px; images `--r-image` 18px; cards and panels `--r-card` 22px
  (`--r-phil`, `--r-dev` and the scene `--radius` all point at it); large blocks (bands, the article head, the
  newsletter, the door rectangle) `--r-block` 30px; terminals `--r-term` = `--r-image`; admin `--r-admin` 16px. Every
  button is the same pill (`--r-button`), in every scene; the shell's controls stay `--r-control` (pill). `--r-0` is
  only for an inner edge that sits flush inside a rounded parent that clips it. `tests/unit/radius.test.ts` fails
  when a card, button or newsletter rule sets a zero radius.
- **Header (every page, r2):** the name **יותם פרום** at the top right → `/`; 5-7 section links with two-cue
  you-are-here (weight + a 2px underline); the search link (below);
  the mode toggle collapsed to the current mode's name, the other two shrunk to a dot and an initial (a hovered one
  opens in place; keyboard focus opens all three) (every link stays labelled; `aria-current` on the current one); the theme toggle as
  an icon only (moon/sun, name in `aria-label`, state in `aria-pressed`). Mobile: a "תפריט" button with text, icon
  and border.
- **Search in the header (2027-01-01, ADR 0008):** from 80rem an icon and the word, a `--r-control` pill between the mode
  switch and the theme button, `aria-current` on a search page. From 64 to 80rem the row is full: the icon only (named
  "חיפוש" / "Search"), section links `--step--1` with an `--sp-1` gap, mode names `--sp-2` padding, panel gap `--sp-2`, the
  name `--step-0`. Below 64rem it leaves the row: the field is the first thing in the menu after its close button.
- **Search field:** a `--r-control` pill on `--raised` with a `--hair` `--muted` border and `--shadow-soft`, at most
  `--measure-wide`, `--step-1` text (`--step-0` in the menu), `--ring` `--accent` when focused.
- **Search pages (three panels):** one panel for each part, side by side from 64rem in one column each, stacked below it
  under a row of three counts. A panel is `--raised`, `--r-block`, `--shadow-soft` under its own `data-mode`, with its seat
  picture on `--band`, `--seat-lamp` or `--seat-night`. A part without results keeps its place and narrows. A matched word
  is `<mark>`: `--sel` ground and a `--rule` `--mark` line. Results do not move or stagger. A part with no result is plain
  text in the row of counts, and a tag or series that alone matched shows in the result's facts with the same mark. The
  words are kept out of the address (ADR 0008).
- **Footer (r2):** the links, then the no-tracking line. No epigraph: Ecclesiastes 7:18 appears once, in the home hero.
- Images: lists and the Philosopher lead `--image-ratio` 16:9; the post and article head image `--image-ratio-wide`
  21:9 (v1.1, Task 4 philosopher). The ratio is reserved before the image loads.
- No nested cards. Elevation is a surface step plus, where a hard 1px frame would look mechanical, a soft shadow
  (`--shadow-soft` at rest, `--shadow-lift` on hover) or the rose glow `--glow-mark` (the newsletter). Dark mode
  swaps them for deeper shadows with a faint light rim. Shadows never carry meaning; focus stays the ring.

## Motion
- One signature moment per surface: the Developer agent run types once; the article's image reveals once.
- **The home below the hero (2026-12-23)** scrolls normally: nothing pinned, no scroll-driven story, everything shown without
  script. It replaces the r4 stage and the 2026-10-28 scroll story.
- **The openers** have one movement: the picture settles in once (`settle`), never with reduced motion.
- Entering the developer side from a Hebrew page (r13): skeleton bars hold `--dur-entry-hold` 350ms, then the content
  rises in over `--dur-entry-rise` 400ms; never on reload, back/forward or reduced motion.
- UI transitions `--dur-hover` 180ms, `--dur-enter` 250ms, `--dur-exit` 150ms; list stagger `--stagger` 50ms per
  item, total capped at `--stagger-max` 400ms; ease `--ease`, no bounce.
- **Transforms and opacity only.** Text never rests below full opacity, and no entrance hides text: entrances move
  (`--rise`), only decoration and View Transition snapshots fade.
- **View Transitions** between pages: CSS `@view-transition { navigation: auto }` for document navigations (every
  mode switch is one, because each mode is its own root layout) and `document.startViewTransition` for in-app
  navigations where supported. Old page out `--dur-vt-old`, new page in `--dur-vt-new`, over the new mode's colour.
- **The guide (r6 G21, G44):** A hint (`role=note`) fades in over `--dur-enter`; the idle bob and blink run only when motion is allowed
  and never when `prefers-reduced-motion: reduce`.
- Typing: `--type-char` per character, `--type-line` per line, total capped at `--type-max`; full text is in the DOM
  and visible without JS.
- Content is visible by default; `prefers-reduced-motion: reduce` removes motion and keeps every state readable.

## Bans (UX book Ch.15/16)
No eyebrow/kicker labels above headings. No nested cards. No decorative grid-paper backgrounds. No identical card grids (r3 R2 overrides this for listings: Yotam asked for cards, each mode in its own look).
No 01/02/03 numbering without a real sequence. No gradient text or blinking decorative cursors. No glow halos or
images moving on hover anywhere. **r6 (G19-G21) overrides every earlier picture rule:** the guide character (`content/character.md`, `public/media/character/*.webp`) is the only illustrated figure, and it is not Yotam and has no likeness to him. No AI-generated image of Yotam anywhere. Yotam appears in exactly one image, his ORIGINAL photo (resized, cropped and compressed only), on the about page and as a small "who" portrait where the site introduces him (alt "יותם פרום"). No text inside generated images.

## Labels
Anything not from Yotam's own material carries **"דוגמה — יותם כותב את הגרסה האמיתית"** (short form **דוגמה**, the
long form kept for assistive tech).

## Tokens

```css
/* DESIGN.md v1 tokens. web/src/styles/tokens.css opens with this block byte for byte (scripts/check-tokens.mjs).
   Axes on <html>: data-theme="light|dark", data-scene="home|dev|phil" and data-mode="home|developer|together|philosopher".
   A data-mode on any element re-themes its subtree, so that element paints its own --bg and --text. */
:root {
  /* type: next/font sets the --ff-* variables on <html> (src/fonts/index.ts); the names after them are fallbacks */
  --font-display: var(--ff-frank, "Frank Ruhl Libre"), "Frank Ruhl Libre", Georgia, serif;
  --font-serif-body: var(--ff-noto-serif, "Noto Serif Hebrew"), "Noto Serif Hebrew", Georgia, serif;
  --font-body: var(--ff-miriam, "Miriam Libre"), "Miriam Libre", system-ui, sans-serif;
  --font-body-en: var(--ff-public, "Public Sans"), "Public Sans", var(--ff-miriam, "Miriam Libre"), "Miriam Libre", system-ui, sans-serif; /* English reading text (the developer section): Latin from Public Sans, Hebrew runs fall back to Miriam Libre */
  --font-mono: var(--ff-mono, "JetBrains Mono"), "JetBrains Mono", var(--ff-miriam, "Miriam Libre"), ui-monospace, monospace;
  --font-sans: var(--font-body);
  --font-serif: var(--font-display);
  --step--1: 0.885rem;
  --step-0: 1.0625rem;
  --step-long: 1.125rem;
  --step-1: 1.275rem;
  --step-2: 1.53rem;
  --step-3: 1.836rem;
  --step-4: 2.203rem;
  --step-6: 3.173rem;
  --display: clamp(2.203rem, 1.6rem + 2.6vw, 3.173rem);
  --verse: clamp(1.836rem, 1.2rem + 2.8vw, 3.173rem);
  --lh-body: 1.5;
  --lh-long: 1.6;
  --lh-head: 1.15;
  --lh-verse: 1.45;
  --lh-body-dark: 1.55;
  --lh-long-dark: 1.65;
  --track-head: -0.015em;
  --track-none: 0;
  --track-body: 0;
  --track-dark: 0.02em;
  --w-regular: 400;
  --w-regular-dark: 400;
  --w-medium: 500;
  --w-bold: 700;
  --measure: 40rem;
  --measure-wide: 46rem;
  --container: 76rem;

  /* space (4px base) */
  --sp-0: 0;
  --sp-1: 0.25rem;
  --sp-2: 0.5rem;
  --sp-3: 0.75rem;
  --sp-4: 1rem;
  --sp-5: 1.5rem;
  --sp-6: 2rem;
  --sp-7: 3rem;
  --sp-8: 4rem;
  --sp-9: 6rem;
  --gutter: clamp(1rem, 0.5rem + 2.5vw, 3rem);
  --tap: 2.75rem;
  --avatar: clamp(3.5rem, 3rem + 2vw, 4rem);
  --cover-cap: 44svh; /* a post cover stays under 45% of the viewport height, with room for the settle-in scale (r8 P3) */
  --screen-h: 100svh; /* one full screen, steady while a phone toolbar moves (r9c: the home stage pins at this height) */
  --hair: 1px;
  --rule: 2px;
  --ring: 3px;
  --ring-offset: 2px;
  --underline-offset: 0.2em;
  --dot: 0.625rem;

  /* layout */
  --bp-sm: 32rem;   /* documentation only: @media (min-width: 32rem) */
  --bp-md: 48rem;   /* documentation only: @media (min-width: 48rem) */
  --bp-lg: 64rem;   /* documentation only: @media (min-width: 64rem) */
  --bp-xl: 80rem;   /* documentation only: @media (min-width: 80rem), the margins open */
  --bp-2xl: 96rem;  /* documentation only: @media (min-width: 96rem), wide screens: the developer reading page grows */
  --margin-w: 14rem;
  --spine-w: 15rem;
  --sidenote-w: 14rem;
  --photo-ratio: 4 / 5;
  --photo-max: 16rem;
  --search-min: 27ch;
  --image-ratio: 16 / 9;
  --image-ratio-wide: 21 / 9;
  --term-max: 34rem;
  --o-faint: 0.3;

  /* radii (r4 H4-10): one rounded scale in every scene, the philosopher's included. Nothing on a page is square. */
  --r-0: 0;            /* only an inner edge that sits flush inside a rounded parent (it clips) */
  --r-1: 8px;          /* small inline marks: code, tags, focus rings */
  --r-2: 16px;         /* notes, notices, the search popover */
  --r-input: 14px;     /* fields and textareas */
  --r-image: 18px;     /* images and their placeholders */
  --r-card: 22px;      /* cards, panels, the abstract, the contents */
  --r-block: 30px;     /* large blocks: bands, the article head, the newsletter */
  --r-phil: var(--r-card);
  --r-dev: var(--r-card);
  --r-term: var(--r-image);
  --r-admin: var(--r-2);
  --r-pill: 999px;
  --r-button: var(--r-pill);  /* every button is the same pill, in every scene */
  --r-control: var(--r-pill); /* the shell's controls (search, toggles, menu): soft pills in every scene (r2 S1) */

  /* soft elevation (r4 H4-10): gentle shadows instead of hard 1px frames; dark adds a faint light rim */
  --shadow-soft: 0 1px 2px #2A211B0F, 0 6px 20px #2A211B14;
  --shadow-lift: 0 2px 6px #2A211B14, 0 14px 36px #2A211B1F;
  --glow-mark: 0 0 0 3px #C0545D33, 0 10px 30px #C0545D29;

  /* the seats (2026-12-23): the section openers' grounds, sampled from the walls of the home picture, and their sizes */
  --seat-night: #22384A; --seat-night-text: #EEF3F7; --seat-night-muted: #C3D0DB; --seat-night-accent: #7EE2C0;
  --seat-lamp: #EBCB9F; --seat-lamp-text: #2A211B; --seat-lamp-muted: #54402F;
  --seat-h: 36rem;
  --seat-h-index: 15rem;
  --seat-pic: 15rem;
  --seat-pic-index: 11.5rem;

  /* motion: transforms and opacity only; nothing rests invisible */
  --dur-hover: 180ms;
  --dur-enter: 250ms;
  --dur-exit: 150ms;
  --dur-vt-old: 150ms;
  --dur-vt-new: 250ms;
  --dur-step: 600ms;
  --dur-entry-hold: 350ms;
  --dur-entry-rise: 400ms;
  --dur-ambient: 40s;
  --dur-loop-tap: 3s;
  --dur-loop-wave: 12s;
  --dur-loop-nod: 22s;
  --dur-loop-page: 32s;
  --dur-loop-flicker: 14s;
  --dur-loop-mote: 60s;
  --dur-loop-blink: 5s;
  --display-xl: clamp(2.6rem, 1.3rem + 5.2vw, 5.25rem);
  --blur-glass: 22px;
  --stagger: 50ms;
  --stagger-max: 400ms;
  --type-char: 18ms;
  --type-line: 220ms;
  --type-max: 3600ms;
  --ease: cubic-bezier(0.2, 0.7, 0.2, 1);
  --rise: 12px;
  --nudge: 4px;

  /* the terminal and the diff: dark islands in both themes */
  --term-bg: #10161D; --term-bar: #18212B; --term-ink: #E3EAF0; --term-muted: #9AA9B6; --term-line: #26313C;
  --term-ok: #46C9A8; --term-prompt: #F0B45A; --term-agent: #8E8EF5; --term-add: #7EE2C0; --term-del: #F2A0A6;
  --diff-add-bg: #E6F4EA; --diff-add-ink: #14532D; --diff-del-bg: #FCE8E6; --diff-del-ink: #8A1C1C;
}
[data-theme="dark"] {
  --shadow-soft: 0 0 0 1px #FFFFFF0F, 0 8px 24px #0000005C;
  --shadow-lift: 0 0 0 1px #FFFFFF14, 0 16px 40px #00000073;
  --glow-mark: 0 0 0 3px #E07B8340, 0 10px 32px #E07B8333;
  --term-bg: #0A0F14; --term-bar: #121920;
  --seat-night: #152736; --seat-lamp: #3A291C; --seat-lamp-text: #EFE5D6; --seat-lamp-muted: #CDBBA5;
  --diff-add-bg: #0F2A22; --diff-add-ink: #7EE2C0; --diff-del-bg: #3A1519; --diff-del-ink: #F2A0A6;
  --lh-body: var(--lh-body-dark); --lh-long: var(--lh-long-dark); --track-body: var(--track-dark);
}

/* home: the daf. Paper, sepia ink, binding red links; rose and teal meet in the margins */
:root, [data-scene="home"], [data-mode="home"] {
  --bg: #FAF6EE; --surface: #F4ECE1; --raised: #FFFDF9; --soft: #F1E6D6; --text: #2A211B; --muted: #6B5A4C;
  --line: #D9CDB8; --accent: #7A1F2B; --on-accent: #FAF6EE; --accent-2: #176E5B; --ok: #176E5B; --mark: #C0545D;
  --thread: #9C7A33; --band: #AC3F48; --band-deep: #7A1F2B; --on-band: #FFFFFF; --sel: #F5E0DE;
  --head-font: var(--font-display); --body-font: var(--font-body); --head-weight: var(--w-medium); --body-size: var(--step-0); --radius: var(--r-phil);
  color-scheme: light;
}
/* developer: the workbench. Light paper, dark terminal islands; teal = verified, indigo = agent, amber = prompt */
[data-scene="dev"], [data-mode="developer"] {
  --bg: #F5F6F2; --surface: #FFFFFF; --raised: #FFFFFF; --soft: #E6F1EC; --text: #141A20; --muted: #4C5864;
  --line: #D5DBD8; --accent: #176E5B; --on-accent: #FFFFFF; --accent-2: #4D4DC4; --ok: #176E5B; --mark: #1E8A73;
  --thread: #A86B0F; --band: #10161D; --band-deep: #18212B; --on-band: #E3EAF0; --sel: #D2E8DF;
  --head-font: var(--font-body); --body-font: var(--font-body); --head-weight: var(--w-bold); --body-size: var(--step-0); --radius: var(--r-dev);
  color-scheme: light;
}
/* English pages (r12: the developer section is lang="en" dir="ltr"): the body face is Public Sans, with Miriam Libre behind it for a Hebrew run. <html> only, so the Hebrew home's developer panel keeps Miriam Libre. */
html[data-mode="developer"] { --font-body: var(--font-body-en); }
/* together (יחד): warm paper with terminal islands; rose and teal together, binding thread as the seam */
[data-scene="together"], [data-mode="together"] {
  --bg: #FAF6EE; --surface: #F1E6D6; --raised: #FFFDF9; --soft: #E3EEE8; --text: #2A211B; --muted: #6B5A4C;
  --line: #D9CDB8; --accent: #AC3F48; --on-accent: #FFFFFF; --accent-2: #176E5B; --ok: #176E5B; --mark: #C0545D;
  --thread: #9C7A33; --band: #AC3F48; --band-deep: #10161D; --on-band: #FFFFFF; --sel: #E6F0EB;
  --head-font: var(--font-display); --body-font: var(--font-body); --head-weight: var(--w-medium); --body-size: var(--step-0); --radius: var(--r-dev);
  color-scheme: light;
}
/* philosopher: Committed. Rose and binding red own the masthead, newest-piece band and article head */
[data-scene="phil"], [data-mode="philosopher"] {
  --bg: #FAF6EE; --surface: #F1E6D6; --raised: #FFFDF9; --soft: #F4E1DF; --text: #2A211B; --muted: #6B5A4C;
  --line: #D9CDB8; --accent: #AC3F48; --on-accent: #FFFFFF; --accent-2: #7A1F2B; --ok: #176E5B; --mark: #C0545D;
  --thread: #9C7A33; --band: #AC3F48; --band-deep: #7A1F2B; --on-band: #FFFFFF; --sel: #F5E0DE;
  --head-font: var(--font-display); --body-font: var(--font-serif-body); --head-weight: var(--w-medium); --body-size: var(--step-long); --radius: var(--r-phil);
  color-scheme: light;
}
/* admin: Restrained. Neutral plus one blue */
[data-scene="admin"], :root:has(.admin-bar) {
  --bg: #F7F7F6; --surface: #FFFFFF; --raised: #FFFFFF; --soft: #E8EEF8; --text: #1B1D21; --muted: #5A5F68;
  --line: #E2E3E5; --accent: #2F5FB3; --on-accent: #FFFFFF; --accent-2: #2F5FB3; --ok: #176E5B; --mark: #2F5FB3;
  --thread: #5A5F68; --band: #1B1D21; --band-deep: #1B1D21; --on-band: #F7F7F6; --sel: #D6E2F5;
  --head-font: var(--font-body); --body-font: var(--font-body); --head-weight: var(--w-bold); --body-size: var(--step-0); --radius: var(--r-admin);
  color-scheme: light;
}
/* dark, chosen: data-theme="dark" on <html> (the head script sets it from storage or the system) */
[data-theme="dark"]:is(:root, [data-scene="home"], [data-mode="home"]), [data-theme="dark"] :is(:root, [data-scene="home"], [data-mode="home"]) {
  --bg: #191210; --surface: #251E1C; --raised: #2E2523; --soft: #2A181C; --text: #EFE5D6; --muted: #BFAE9A;
  --line: #3E302A; --accent: #D3AE62; --on-accent: #191210; --accent-2: #46C9A8; --ok: #46C9A8; --mark: #E07B83;
  --thread: #D3AE62; --band: #5C1A24; --band-deep: #3F1219; --on-band: #EFE5D6; --sel: #5C1A24;
  color-scheme: dark;
}
[data-theme="dark"]:is([data-scene="dev"], [data-mode="developer"]), [data-theme="dark"] :is([data-scene="dev"], [data-mode="developer"]) {
  --bg: #0F1419; --surface: #1B2025; --raised: #232A30; --soft: #0F2122; --text: #E3EAF0; --muted: #9AA9B6;
  --line: #26313C; --accent: #46C9A8; --on-accent: #0F1419; --accent-2: #8E8EF5; --ok: #46C9A8; --mark: #46C9A8;
  --thread: #F0B45A; --band: #0A0F14; --band-deep: #0A0F14; --on-band: #E3EAF0; --sel: #1F3A40;
  color-scheme: dark;
}
[data-theme="dark"]:is([data-scene="together"], [data-mode="together"]), [data-theme="dark"] :is([data-scene="together"], [data-mode="together"]) {
  --bg: #1A1716; --surface: #24201E; --raised: #2D2826; --soft: #1F2A26; --text: #ECE4D8; --muted: #B9AE9F;
  --line: #3A332F; --accent: #E07B83; --on-accent: #1A1716; --accent-2: #46C9A8; --ok: #46C9A8; --mark: #E07B83;
  --thread: #D3AE62; --band: #5C1A24; --band-deep: #0A0F14; --on-band: #ECE4D8; --sel: #1A2E29;
  color-scheme: dark;
}
[data-theme="dark"]:is([data-scene="phil"], [data-mode="philosopher"]), [data-theme="dark"] :is([data-scene="phil"], [data-mode="philosopher"]) {
  --bg: #1C1513; --surface: #271D1A; --raised: #302422; --soft: #3A2224; --text: #EFE5D6; --muted: #BFAE9A;
  --line: #3E302A; --accent: #E07B83; --on-accent: #1C1513; --accent-2: #D3AE62; --ok: #46C9A8; --mark: #E07B83;
  --thread: #D3AE62; --band: #5C1A24; --band-deep: #3F1219; --on-band: #EFE5D6; --sel: #5C1A24;
  color-scheme: dark;
}
[data-theme="dark"]:is([data-scene="admin"], :root:has(.admin-bar)), [data-theme="dark"] :is([data-scene="admin"], :root:has(.admin-bar)) {
  --bg: #16181C; --surface: #1F2227; --raised: #272B31; --soft: #1E2A3D; --text: #E6E8EB; --muted: #A3A9B3;
  --line: #30343B; --accent: #8DB0F0; --on-accent: #16181C; --accent-2: #8DB0F0; --ok: #46C9A8; --mark: #8DB0F0;
  --thread: #A3A9B3; --band: #0A0F14; --band-deep: #0A0F14; --on-band: #E6E8EB; --sel: #24385A;
  color-scheme: dark;
}
/* dark, no script ran: follow the system (the same values as above) */
@media (prefers-color-scheme: dark) {
:root:not([data-theme]) {
  --shadow-soft: 0 0 0 1px #FFFFFF0F, 0 8px 24px #0000005C;
  --shadow-lift: 0 0 0 1px #FFFFFF14, 0 16px 40px #00000073;
  --glow-mark: 0 0 0 3px #E07B8340, 0 10px 32px #E07B8333;
  --term-bg: #0A0F14; --term-bar: #121920;
  --seat-night: #152736; --seat-lamp: #3A291C; --seat-lamp-text: #EFE5D6; --seat-lamp-muted: #CDBBA5;
  --diff-add-bg: #0F2A22; --diff-add-ink: #7EE2C0; --diff-del-bg: #3A1519; --diff-del-ink: #F2A0A6;
  --lh-body: var(--lh-body-dark); --lh-long: var(--lh-long-dark); --track-body: var(--track-dark);
}
:root:not([data-theme]):is(:root, [data-scene="home"], [data-mode="home"]), :root:not([data-theme]) :is(:root, [data-scene="home"], [data-mode="home"]) {
  --bg: #191210; --surface: #251E1C; --raised: #2E2523; --soft: #2A181C; --text: #EFE5D6; --muted: #BFAE9A;
  --line: #3E302A; --accent: #D3AE62; --on-accent: #191210; --accent-2: #46C9A8; --ok: #46C9A8; --mark: #E07B83;
  --thread: #D3AE62; --band: #5C1A24; --band-deep: #3F1219; --on-band: #EFE5D6; --sel: #5C1A24;
  color-scheme: dark;
}
:root:not([data-theme]):is([data-scene="dev"], [data-mode="developer"]), :root:not([data-theme]) :is([data-scene="dev"], [data-mode="developer"]) {
  --bg: #0F1419; --surface: #1B2025; --raised: #232A30; --soft: #0F2122; --text: #E3EAF0; --muted: #9AA9B6;
  --line: #26313C; --accent: #46C9A8; --on-accent: #0F1419; --accent-2: #8E8EF5; --ok: #46C9A8; --mark: #46C9A8;
  --thread: #F0B45A; --band: #0A0F14; --band-deep: #0A0F14; --on-band: #E3EAF0; --sel: #1F3A40;
  color-scheme: dark;
}
:root:not([data-theme]):is([data-scene="together"], [data-mode="together"]), :root:not([data-theme]) :is([data-scene="together"], [data-mode="together"]) {
  --bg: #1A1716; --surface: #24201E; --raised: #2D2826; --soft: #1F2A26; --text: #ECE4D8; --muted: #B9AE9F;
  --line: #3A332F; --accent: #E07B83; --on-accent: #1A1716; --accent-2: #46C9A8; --ok: #46C9A8; --mark: #E07B83;
  --thread: #D3AE62; --band: #5C1A24; --band-deep: #0A0F14; --on-band: #ECE4D8; --sel: #1A2E29;
  color-scheme: dark;
}
:root:not([data-theme]):is([data-scene="phil"], [data-mode="philosopher"]), :root:not([data-theme]) :is([data-scene="phil"], [data-mode="philosopher"]) {
  --bg: #1C1513; --surface: #271D1A; --raised: #302422; --soft: #3A2224; --text: #EFE5D6; --muted: #BFAE9A;
  --line: #3E302A; --accent: #E07B83; --on-accent: #1C1513; --accent-2: #D3AE62; --ok: #46C9A8; --mark: #E07B83;
  --thread: #D3AE62; --band: #5C1A24; --band-deep: #3F1219; --on-band: #EFE5D6; --sel: #5C1A24;
  color-scheme: dark;
}
:root:not([data-theme]):is([data-scene="admin"], :root:has(.admin-bar)), :root:not([data-theme]) :is([data-scene="admin"], :root:has(.admin-bar)) {
  --bg: #16181C; --surface: #1F2227; --raised: #272B31; --soft: #1E2A3D; --text: #E6E8EB; --muted: #A3A9B3;
  --line: #30343B; --accent: #8DB0F0; --on-accent: #16181C; --accent-2: #8DB0F0; --ok: #46C9A8; --mark: #8DB0F0;
  --thread: #A3A9B3; --band: #0A0F14; --band-deep: #0A0F14; --on-band: #E6E8EB; --sel: #24385A;
  color-scheme: dark;
}
}
```
