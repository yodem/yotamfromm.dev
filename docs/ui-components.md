# UI components and styles (v3 Phase 1 Task 4, foundation)

What the surface agents (home, developer, together, philosopher, post/article, admin) build on. Contract:
`DESIGN.md` v1 (repo root). Token gate: `cd web && node scripts/check-tokens.mjs` (must stay green).

## Rules for surface CSS
- Put each surface's CSS in `web/src/styles/surfaces/<surface>.css` and import it from that surface's page or
  component (`import "@/styles/surfaces/home.css";`). Do not edit `globals.css`; it imports, in order: tokens, base,
  shell, ui, slots, pages (interim), admin, motion.
- Only `var(--token)` from DESIGN.md's css block. No colour, length or duration literals (`0`, `%`, `fr` and
  unitless numbers are fine), no `color-mix()`/`rgba()`. Breakpoints: `@media (min-width: 32rem | 48rem | 64rem | 80rem)`.
  Need a new value? Add it to the block in `DESIGN.md`, copy the block byte for byte into `web/DESIGN.md` and to the
  top of `web/src/styles/tokens.css`.
- TSX: no colour literals; `style={{...}}` values must be `var(--token)`. SVGs use `currentColor` and CSS classes.
- Transitions: `transform`/`opacity` only, `--dur-hover`/`--dur-enter`/`--dur-exit`, `--ease`. Text never rests below
  full opacity and no text entrance fades: entrances move (`--rise`). Wrap motion in
  `@media (prefers-reduced-motion: no-preference)`; motion.css's reduce block switches everything off anyway.
- One signature moment per surface (home: the margin writes itself; developer: the agent run types once; article:
  the image settles in once).
- Strip from Stitch: English eyebrows/kickers, invented numbers, model names, PIDs, blinking cursors, nested cards,
  grid paper, gradient text, glows, images moving on hover.

## Scenes and themes
- `<html>` carries `data-theme` (`light|dark`, set before paint by the head script; system default),
  `data-scene` (`home|dev|together|phil`, from `SCENE_OF` in `lib/modes.ts`) and `data-mode`
  (`home|developer|together|philosopher`). Tokens select on both (`[data-scene="together"], [data-mode="together"]`).
  The middle mode was renamed in R3; its old URLs redirect (308) to `/together` (`web/src/lib/redirects.ts`).
- **`data-mode` on any element re-themes its subtree** (e.g. each part of the home door rectangle: `<div data-mode="developer">`). That
  element must paint its own ground: add the class `scene` (`background-color: var(--bg); color: var(--text)`) or
  set them in your CSS. Never put `data-mode` on a text element over another scene's ground.
- Admin: the html stays `data-scene="home"` (the 404 must look like any missing page); the Restrained admin scene
  switches on where a page renders `.admin-bar` (`:root:has(.admin-bar)`).

### Colour roles (every scene × theme defines all of them; contrast measured, 0 AA failures)
`--bg --surface --raised --soft` grounds; `--text --muted` ink; `--line` hairlines; `--accent --on-accent` links,
primary button, focus fill; `--accent-2` second voice (teal in home/together, binding red in philosopher, indigo in
developer); `--ok` verified; `--mark --thread` graphics only (≥ 3:1, never small text); `--band --band-deep
--on-band` the committed colour fields (philosopher rose and binding bands, the developer/together terminal island);
`--sel` selection. Theme-level: `--term-bg --term-bar --term-ink --term-muted --term-line --term-ok --term-prompt
--term-agent --term-add --term-del`, `--diff-add-bg --diff-add-ink --diff-del-bg --diff-del-ink`.
Per scene: `--head-font --body-font --head-weight --body-size --radius`.

### Type tokens
`--font-display` (Frank Ruhl Libre), `--font-serif-body` (Noto Serif Hebrew), `--font-body` (Miriam Libre), `--font-mono` (JetBrains Mono; real code only). Aliases kept for
`scripts/make-og.mjs`: `--font-sans` = body, `--font-serif` = display. Sizes `--step--1 … --step-6`, `--step-long`
(18px reading body), `--display`, `--verse`; `--lh-body --lh-long --lh-head --lh-verse`; `--measure` 40rem,
`--measure-wide`, `--container` 76rem, `--margin-w` (margins open at 80rem), `--spine-w` (unused since r3 R5 removed the home spine door; kept in the token block).

## Files created or rewritten by Task 4

### Styles (`web/src/styles/`)
| File | Holds |
|---|---|
| `tokens.css` | DESIGN.md v1's css block, byte for byte (nothing after it) |
| `base.css` | reset, type, underlined links, focus = accent fill, `::selection`, caret, scrollbar colours, skip link, `.container`, `.sr-only`, `.btn`/`.btn-primary`, `.chip`, `.tags`, `.notice`, forms (`.form`, `.field`, `label`, inputs), `.scene` |
| `shell.css` | `.site-header`, `.brand`, `.section-nav` (two-cue current), `.mode-toggle` (+ `.mode-thumb`, `.mode-dot`, `[data-collapsed]`), `.theme-toggle`, `.menu-button`/`.menu-panel`, `.site-footer` (no epigraph since r2) |
| `ui.css` | the components below |
| `slots.css` | `.slot`, `.slot-comments`, `.slot-subscribe`, `.image-slot` (+ placeholder art) |
| `motion.css` | View Transitions, `.stagger`, `.reveal`, `.type-once`, image settle, reduced motion |
| `pages.css` | interim styles for Task 3's page classes (`.page-head`, `.rows`, `.door`, `.item-*`, `.abstract`, ...). Surfaces may override in their own files |
| `admin.css` | `.admin-*` |

### Shell components (`web/src/components/`)
- `Header.tsx`: row one = `.brand` (`<a class="brand" href="/">יותם פרום</a>`, top right), `.header-tools`
  (ModeToggle), ThemeToggle; row two (≥ 48rem) = SectionNav; phones fold SectionNav behind
  "תפריט". Philosopher sections come from `PHILOSOPHER_NAV` (lib/modes.ts: סקירה, בלוג, מאמרים). Renders `RouteSettled`.
- `ModeToggle.tsx`: three plain `<a>` segments (cross-mode = document navigation), `aria-current="true"` on the
  current mode, thumb with `view-transition-name: mode-thumb`. r2 S2: only the current mode shows its name; the other
  two collapse to a dot and initial (`data-collapsed`, name kept visually hidden as the accessible name) and expand
  on hover or focus, reduced-motion safe. On shared pages all three show.
- `ThemeToggle.tsx` (r2 S3): icon only, no visible words. Constant `aria-label` "ערכת נושא כהה", state in
  `aria-pressed`, moon/sun, cross-fades via `startViewTransition` where allowed.
- `Footer.tsx`: links (modes, about, contact, privacy, RSS), the no-tracking line (only while the build has no
  `NEXT_PUBLIC_GA_ID`), copyright. No epigraph (r2 S5): Ecclesiastes 7:18 appears once, in the home hero.
- `sefaria/SefariaLinker.tsx` (r4 H4-14..16): the Sefaria Linker v3, mounted in the philosopher and together root
  layouts only (never home, developer or admin), `next/script` `lazyOnload`, Hebrew interface, scoped to `.read-body`,
  `.bt-prose` and `.item-body`. If a body container class is renamed, update `BODY_SELECTORS` in
  `components/sefaria/config.ts` (the CSP and the tests read the same file).
- `fonts.ts` + `web/src/fonts/index.ts`: next/font/google faces as `--ff-frank --ff-noto-serif
  --ff-miriam --ff-mono` (only `tokens.css` reads these; use the role tokens). The Rubik/Frank woff2 files stay for
  `make-og.mjs`.

### Motion (`web/src/components/motion/`, barrel `@/components/motion`)
- `<TypeOnce lines={TypedLine[]} className? />` (client). `TypedLine = { text; className?; typed?; prompt? }`.
  Types once when 35% in view; full text in the server HTML, visible without JS, with reduced motion and in print;
  untyped rest keeps its space (no layout shift); a hidden copy feeds assistive tech while typing. Timing tokens
  `--type-char`, `--type-line`, capped at `--type-max`. Usually used through `Terminal typed`.
- `<Reveal as? className?>`: rises into place on scroll (scroll-driven CSS, transform only); visible at rest.
- `<Stagger as?="ul" className?>`: direct children rise in `--stagger` apart, capped at `--stagger-max` (400ms).
- `<TransitionLink href>` (client): same-mode links animated with `document.startViewTransition` (progressive).
  For links into another mode use AppLink/`<a>`; `@view-transition { navigation: auto }` animates those, over the
  new mode's `--soft`.
- `RouteSettled` (rendered by Header), `view-transition.ts` (`navigateWithTransition`, `withTransition`),
  `reduced-motion.ts` (`useReducedMotion`, `prefersReducedMotion`, `cssMs(el, "--token", fallback)`).

### Presentational (`web/src/components/ui/`, barrel `@/components/ui`)
- `<Terminal title lines={TranscriptLine[]} caption? typed? className? sample | source="..." />`: a dark recorded-
  transcript panel (`dir="ltr"`). **Provenance is required by the type**: `sample` renders the "דוגמה" tag in the
  bar; `source` (a real run: tool, command, date) is shown in the caption. `TranscriptLine = { kind: "cmd" | "out" |
  "agent" | "ok" | "warn" | "add" | "del" | "note"; text }`; `cmd` gets the `$ ` prompt and is the typed kind.
  Use real commands of Yotam's tools only (academic-writer, verify-citation style); no invented numbers.
- `<DiffView file rows={DiffRow[]} labels={{ add, del }} caption? sample | source />`: `DiffRow = { kind: "ctx" |
  "add" | "del"; text; line? }`; +/− signs plus hidden words, Hebrew rows `dir="auto"`.
- `<VerifiedMark label detail? />`: the verified-node motif (filled check in `--ok` + the word).
- `<SampleTag long? />`: "דוגמה" (the rest of "דוגמה — יותם כותב את הגרסה האמיתית" for assistive tech); `long` shows
  the whole sentence. Text from `SAMPLE_LABEL` in `lib/site.ts`.
- `<PortraitPlaceholder label note? />`: labelled photo placeholder (`role="img"`), doorway motif, `--photo-ratio`.
- `<ItemRow item headingLevel?=3 showMode? showSummary?=true />` (async server): type mark (glyph + word), title link,
  date, sample tag, summary. Wrap rows as `<Stagger as="ul" className="item-rows"><li><ItemRow .../></li></Stagger>`.
- `transcript.ts`: `TranscriptLine`, `TranscriptKind`, `Provenance`, `PROMPT`.

### Slots (`web/src/components/slots/`)
- `ImageSlot({ item, priority?, reveal?, className? })`: ratio reserved (`--image-ratio`); without `item.image` a
  themed folio placeholder (hidden from AT); `reveal` = the article's one-time settle-in.
- `CommentsSlot`, `SubscribeSlot`: markup unchanged from Task 3 (Phase 2/3 fill them); styled by
  `slots.css` (`.slot-comments` thread rule, `.slot-subscribe` endpaper panel with a rose edge).

### Layouts
- `web/src/app/admin/layout.tsx`: now loads the fonts and the theme script; stays `lang="en" dir="ltr"` (Phase 3's
  English admin) and `data-scene="home"`.
- The four mode layouts are unchanged (RootShell, not Task 4's file, renders the shell).
