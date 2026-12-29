# web/DESIGN.md (generated copy)

The token gate (`scripts/check-tokens.mjs`) reads the first `css` block of this file. It is a byte-identical copy of
the block in the repo root's `DESIGN.md` v1, which is the contract and holds the rationale, the picks and the
contrast floors. Change a value there first, then copy the block here and to the top of `src/styles/tokens.css`.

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
