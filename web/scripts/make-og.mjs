// Renders the static Open Graph card for each scene into public/og/<scene>.jpg (1200x630).
// JPEG, not PNG: the painted characters make a PNG 0.6-0.9 MB, too big for some link previews (WhatsApp ~300 KB).
// Run by hand when the design or the card text changes, then commit the PNGs; the app never generates images at
// runtime. Colours and fonts come from the design tokens and the self-hosted fonts, not from literals here.
// Usage: node scripts/make-og.mjs
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public", "og");
mkdirSync(out, { recursive: true });
const tokens = readFileSync(join(root, "src/styles/tokens.css"), "utf8");
const font = (f) => pathToFileURL(join(root, "src/fonts", f)).href;

// v4: every scene's card shows its own character beside the name and a line (Yotam, 2026-10-27): home both of them,
// each mode its own. Hebrew only, copy from messages/he.json except the home and developer lines, which are Yotam's own. No kicker
// (eyebrows are banned in DESIGN.md).
const he = JSON.parse(readFileSync(join(root, "messages/he.json"), "utf8"));
const NAME = he.home.metaTitle;
// A mode's name is two lines, the site name over the mode's: a single line wraps mid-name in the text column.
const mode = (m, focus = "50% 45%") =>
  ({ name: `${NAME}<br>${he.home.doors[m].title}`, line: he.home.doors[m].short, cta: he.home.doors[m].enter, picture: `media/character/${m}.webp`, focus });
const CARDS = {
  home: { name: NAME, line: "פילוסופיה, טכנולוגיה ומה שביניהם.", cta: he.home.heroSub, picture: "media/character/hero-wide.webp", focus: "50% 45%" },
  dev: { ...mode("developer"), line: "Software Engineer and AI Enablement" }, // Yotam's own line (2026-10-27)
  together: mode("together"),
  phil: mode("philosopher", "50% 15%"), // the pen on its head sits near the top edge
};

const picture = (file) => `data:image/webp;base64,${readFileSync(join(root, "public", file)).toString("base64")}`;

const html = (scene) => `<!doctype html><html lang="he" dir="rtl" data-scene="${scene}" data-theme="light"><head><meta charset="utf-8"><style>
${tokens}
@font-face { font-family: "OG Sans"; src: url("${font("rubik-hebrew-wght-normal.woff2")}"); font-weight: 300 900; }
@font-face { font-family: "OG Serif"; src: url("${font("frank-ruhl-libre-hebrew-wght-normal.woff2")}"); font-weight: 300 900; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; background: var(--bg); color: var(--text); font-family: "OG Sans", sans-serif; display: grid; grid-template-columns: 440px 1fr; border-block-end: 18px solid var(--mark); }
.text { display: grid; align-content: center; gap: 32px; padding-inline: 56px 40px; }
h1 { font-family: "OG Serif", serif; font-size: 84px; font-weight: 650; letter-spacing: -0.015em; line-height: 1.05; }
.line { font-size: 36px; color: var(--muted); line-height: 1.3; text-wrap: balance; text-align: right; } /* an English line too */
/* a call to action, so the card reads as something to click (the hero's invitation, or the door's "enter" label) */
.cta { justify-self: start; white-space: nowrap; font-size: 26px; font-weight: 600; color: var(--bg); background: var(--mark); padding: 10px 24px; border-radius: 999px; }
img { width: 100%; height: 612px; object-fit: cover; }
</style></head><body><div class="text"><h1>${CARDS[scene].name}</h1><p class="line" dir="auto">${CARDS[scene].line}</p><p class="cta">${CARDS[scene].cta.replace(/\.$/, "")} ←</p></div><img src="${picture(CARDS[scene].picture)}" style="object-position: ${CARDS[scene].focus}" alt=""></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const scene of Object.keys(CARDS)) {
  await page.setContent(html(scene));
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  await page.screenshot({ path: join(out, `${scene}.jpg`), type: "jpeg", quality: 82 });
  console.log(`public/og/${scene}.jpg`);
}
await browser.close();
