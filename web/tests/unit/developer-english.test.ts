// r12 task 3: the developer section is English and left-to-right. The unit half: the English catalogue covers every
// key a developer page reads, the locale is a function of the mode, developer tags are English slugs with a redirect
// from every old Hebrew URL, and the feeds, twins and Markdown renderer say which language they are in.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { XMLParser } from "fast-xml-parser";
import { describe, expect, it } from "vitest";
import { dirOf, langAttrs, localeOfMode, OG_LOCALE, routing } from "@/i18n/routing";
import { DEVELOPER_TAG_MAP, DEVELOPER_TAG_REDIRECTS } from "@/lib/redirects";
import { getItems } from "@/lib/items";
import { renderMarkdown } from "@/lib/markdown";
import { feedLocale, renderFeed } from "@/lib/rss";
import { itemMarkdown } from "@/lib/agents/markdown";
import { parseStory } from "@/components/developer/story";
import { viewsLabel } from "@/lib/views/label";
import { emailFieldError, serverErrorMessage } from "@/lib/newsletter/validate";
import HE from "../../messages/he.json";
import EN from "../../messages/en.json";

type Tree = { [k: string]: string | Tree | string[] };
const get = (o: Tree, dotted: string): unknown => dotted.split(".").reduce<unknown>((x, k) => (x && typeof x === "object" ? (x as Tree)[k] : undefined), o);
const leaves = (o: Tree, p = ""): string[] =>
  Object.entries(o)
    .filter(([k]) => !(p === "" && k.startsWith("_")))
    .flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? leaves(v as Tree, `${p}${k}.`) : [`${p}${k}`]));
const hasHebrew = (s: string) => /[֐-׿]/.test(s);

describe("the locale is a function of the mode", () => {
  it("developer is English and left-to-right; every other mode, and the mode-less pages, are Hebrew and right-to-left", () => {
    expect(routing.locales).toEqual(["he", "en"]);
    expect(routing.localePrefix).toBe("never");
    expect(localeOfMode("developer")).toBe("en");
    for (const m of ["together", "philosopher", "home", undefined] as const) expect(localeOfMode(m)).toBe("he");
    expect(dirOf("en")).toBe("ltr");
    expect(dirOf("he")).toBe("rtl");
    expect(OG_LOCALE).toEqual({ he: "he_IL", en: "en_US" });
  });
  it("an item in another language than its page carries its own lang and dir, and nothing otherwise", () => {
    expect(langAttrs("he", "en")).toEqual({ lang: "he", dir: "rtl" });
    expect(langAttrs("en", "he")).toEqual({ lang: "en", dir: "ltr" });
    expect(langAttrs("en", "en")).toEqual({});
  });
});

describe("messages/en.json covers the developer section", () => {
  const scope = (EN as unknown as { _scope: string[] })._scope;
  const inScope = (k: string) => scope.some((s) => k === s || k.startsWith(`${s}.`));

  it("has every he.json key inside its scope, and no key he.json lacks", () => {
    const he = new Set(leaves(HE as unknown as Tree));
    const en = new Set(leaves(EN as unknown as Tree));
    expect([...he].filter((k) => inScope(k) && !en.has(k))).toEqual([]);
    expect([...en].filter((k) => !he.has(k))).toEqual([]);
  });

  it("keeps the same placeholders as the Hebrew message, so a count or a name is never dropped", () => {
    const ph = (s: string) => [...s.matchAll(/\{(\w+)(?:,|\})/g)].map((m) => m[1]).sort().join(",");
    for (const k of leaves(EN as unknown as Tree)) {
      const e = get(EN as unknown as Tree, k);
      const h = get(HE as unknown as Tree, k);
      if (typeof e === "string" && typeof h === "string") expect(ph(e), k).toBe(ph(h));
    }
  });

  it("has no Hebrew letter in the English catalogue, apart from the names the site keeps in Hebrew", () => {
    const allowed = new Set<string>([]);
    const bad = leaves(EN as unknown as Tree).filter((k) => {
      const v = get(EN as unknown as Tree, k);
      return typeof v === "string" && hasHebrew(v) && !allowed.has(k);
    });
    expect(bad).toEqual([]);
  });

  // The static key scan: every t("key") a developer page's source reads from a namespace exists in en.json. This is the
  // test that fails when someone adds a key to a developer page and forgets the English message.
  const roots = [
    "src/app/(developer)",
    "src/components/developer",
    ...["Header", "Footer", "Breadcrumbs", "ItemPage", "ItemList", "ModeTagPage", "LabelPage", "NotFoundView", "Employer", "labels"].map((f) => `src/components/${f}`),
    "src/components/ui/ItemGrid.tsx",
    "src/components/ui/ItemRow.tsx",
    "src/components/scene/SceneLead.tsx",
    "src/components/slots/SubscribeSlot.tsx",
    "src/components/RootShell.tsx",
  ];
  const files = (p: string): string[] => {
    const full = path.join(process.cwd(), p);
    for (const ext of ["", ".tsx", ".ts"]) {
      const f = full + ext;
      if (fs.existsSync(f) && fs.statSync(f).isFile()) return [f];
    }
    return fs.existsSync(full) ? fs.readdirSync(full, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(p, e.name)) : /\.(tsx?|ts)$/.test(e.name) ? [path.join(full, e.name)] : [])) : [];
  };
  const used: { file: string; key: string; dynamic: boolean }[] = [];
  for (const f of roots.flatMap(files)) {
    const src = fs.readFileSync(f, "utf8");
    for (const m of src.matchAll(/const (\w+) = await getTranslations\(\{[^}]*namespace: "([^"]+)"/g)) {
      const [, v, ns] = m;
      for (const u of src.matchAll(new RegExp(`\\b${v}(?:\\.has)?\\(\\s*(["\`])([^"\`$]*)(\\$\\{)?`, "g")))
        used.push({ file: path.relative(process.cwd(), f), key: `${ns}.${u[2]}`.replace(/\.$/, ""), dynamic: !!u[3] || u[1] === "`" && u[3] !== undefined });
    }
  }
  it("reads some keys (the scan itself works)", () => expect(used.length).toBeGreaterThan(40));
  it("finds every static key a developer page reads in en.json, and every dynamic prefix", () => {
    const missing = used.filter((u) => get(EN as unknown as Tree, u.dynamic ? u.key.replace(/\.$/, "") : u.key) === undefined);
    expect(missing.map((u) => `${u.file}: ${u.key}`)).toEqual([]);
  });

  it("check-messages fails when a developer key is missing from en.json", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "msgs-en-"));
    const broken = JSON.parse(JSON.stringify(EN));
    delete broken.developer.hero.contact;
    fs.writeFileSync(path.join(dir, "he.json"), JSON.stringify(HE));
    fs.writeFileSync(path.join(dir, "en.json"), JSON.stringify(broken));
    const r = spawnSync("node", [path.join(process.cwd(), "scripts", "check-messages.mjs"), dir], { encoding: "utf8" });
    fs.rmSync(dir, { recursive: true, force: true });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("missing in en.json: developer.hero.contact");
  });
  it("check-messages passes on the real catalogues", () => {
    const r = spawnSync("node", [path.join(process.cwd(), "scripts", "check-messages.mjs")], { encoding: "utf8" });
    expect(r.status, r.stderr).toBe(0);
  });
});

describe("developer tags are English slugs, and every old Hebrew tag URL redirects", () => {
  const dev = getItems({ includeDrafts: true }).filter((i) => i.mode === "developer");
  it("every developer item tag is a lowercase hyphenated English slug", () => {
    for (const i of dev) for (const t of i.tags) expect(t, `${i.slug}: ${t}`).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
  it("maps each Hebrew tag to an English slug, and each is redirected permanently with the trailing slash", () => {
    expect(Object.keys(DEVELOPER_TAG_MAP).every(hasHebrew)).toBe(true);
    expect(Object.values(DEVELOPER_TAG_MAP).every((v) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v))).toBe(true);
    expect(DEVELOPER_TAG_REDIRECTS).toHaveLength(Object.keys(DEVELOPER_TAG_MAP).length);
    for (const r of DEVELOPER_TAG_REDIRECTS) {
      expect(r.permanent).toBe(true);
      expect(r.source).toMatch(/^\/developer\/tags\/[^/]+$/);
      expect(r.destination).toMatch(/^\/developer\/tags\/[a-z0-9-]+\/$/);
    }
  });
  it("every English tag the map points to is a tag some developer item carries (no redirect to a 404)", () => {
    const tags = new Set(dev.flatMap((i) => i.tags));
    for (const en of new Set(Object.values(DEVELOPER_TAG_MAP))) expect(tags.has(en), en).toBe(true);
  });
});

describe("feeds, twins and the renderer say which language they are in", () => {
  it("the developer feed is English and the feed of everything marks each developer item", () => {
    expect(feedLocale("developer")).toBe("en");
    expect(feedLocale("all")).toBe("he");
    expect(feedLocale("philosopher")).toBe("he");
    const dev = new XMLParser().parse(renderFeed("developer")).rss.channel;
    expect(dev.language).toBe("en");
    expect(dev.title).toBe("Yotam Fromm: Developer");
    const all = renderFeed("all");
    expect(new XMLParser().parse(all).rss.channel.language).toBe("he");
    expect(all).toContain("<dc:language>en</dc:language>");
    expect(all).toContain("<dc:language>he</dc:language>");
  });
  it("a developer item's Markdown twin says lang: en when the item is English, and uses English labels", () => {
    const base = getItems({ includeDrafts: true }).find((i) => i.mode === "developer")!;
    const md = itemMarkdown({ ...base, lang: "en", series: undefined, abstract: "An abstract." });
    expect(md).toContain("lang: en");
    expect(md).toContain('author: "Yotam Fromm"');
    expect(md).toContain("## Abstract");
    expect(itemMarkdown({ ...base, mode: "philosopher", lang: "he" } as typeof base)).toContain("lang: he");
    // the content language is the item's own; the chrome keeps the mode's locale (English labels on a Hebrew developer item)
    const he = itemMarkdown({ ...base, lang: "he", series: undefined, abstract: "תקציר." });
    expect(he).toContain("lang: he");
    expect(he).not.toContain("lang: en");
    expect(he).toContain('author: "Yotam Fromm"');
    expect(he).toContain("## Abstract");
  });
  it("Markdown for an English body gives every block its own direction (dir=auto); a Hebrew body is untouched", async () => {
    const body = "An English paragraph.\n\nפסקה בעברית.\n\n- item\n\n> ציטוט\n";
    const en = await renderMarkdown(body, "en");
    expect(en).toContain('<p dir="auto">פסקה בעברית.</p>');
    expect(en).toContain('<p dir="auto">An English paragraph.</p>');
    expect(en).toContain('<blockquote dir="auto">');
    expect(en).toContain('<ul dir="auto">'); // a list takes its direction as a whole: the bullet and the indent stay on one side
    expect(en).not.toContain('<li dir');
    expect(await renderMarkdown(body, "he")).not.toContain("dir=");
  });
  it("English footnote labels for an English body", async () => {
    expect(await renderMarkdown("x[^1]\n\n[^1]: note", "en")).toContain("Footnotes");
  });
});

describe("the project story reads English headings too", () => {
  it("`## The problem`, `## What I built`, `## What changed` are the three rows", () => {
    const s = parseStory({ summary: "", body: "Intro.\n\n## The problem\n\nP\n\n## What I built\n\nB\n\n## What changed\n\nC\n\n## Other\n\nO" });
    expect(s).toMatchObject({ problem: "P", changed: "C" });
    expect(s.built).toBe("Intro.\n\nB");
    expect(s.rest).toContain("## Other");
  });
});

describe("small English strings", () => {
  it("view counts and the subscribe form's messages follow the page's language", () => {
    expect(viewsLabel(1, "en")).toBe("1 view");
    expect(viewsLabel(1234, "en")).toBe("1,234 views");
    expect(viewsLabel(3)).toBe("3 צפיות");
    expect(emailFieldError("", "en")).toMatch(/No email address/);
    expect(emailFieldError("x", "en")).toMatch(/missing the @/);
    expect(emailFieldError("", "he")).toMatch(/לא הוזנה/);
    expect(serverErrorMessage("network", "en")).toMatch(/internet connection/);
    expect(hasHebrew(serverErrorMessage("unknown", "en"))).toBe(false);
  });
});
