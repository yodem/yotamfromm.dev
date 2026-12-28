// H4-14..16: the Sefaria Linker runs on philosopher and together pages only, scoped to the item body, in Hebrew,
// loaded lazily, with the CSP allowing exactly its one host. Source-level checks (the e2e spec checks the browser).
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  BODY_SELECTORS,
  EXCLUDE_FALLBACK,
  EXCLUDE_WITH_HAS,
  LINKER_SRC,
  LINKER_FONT_ORIGIN,
  LINKER_STYLE_ORIGIN,
  SEFARIA_ORIGIN,
  linkerOptions,
} from "@/components/sefaria/config";

const web = path.resolve(__dirname, "../..");
const read = (p: string) => fs.readFileSync(path.join(web, p), "utf8");

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p) : /\.(tsx?|mjs)$/.test(d.name) ? [p] : [];
  });
}

describe("Sefaria Linker: where it mounts", () => {
  const importers = walk(path.join(web, "src"))
    .filter((f) => !f.includes(`${path.sep}components${path.sep}sefaria${path.sep}`))
    .filter((f) => /components\/sefaria\/SefariaLinker/.test(fs.readFileSync(f, "utf8")))
    .map((f) => path.relative(web, f).split(path.sep).join("/"))
    .sort();

  it("is imported by the philosopher and together root layouts and nothing else", () => {
    expect(importers).toEqual(["src/app/(philosopher)/layout.tsx", "src/app/(together)/layout.tsx"]);
  });

  it.each(["(philosopher)", "(together)"])("%s layout renders <SefariaLinker />", (g) => {
    expect(read(`src/app/${g}/layout.tsx`)).toMatch(/<SefariaLinker\s*\/>/);
  });

  it("the home, developer and admin layouts never load it", () => {
    const others = walk(path.join(web, "src/app")).filter(
      (f) => /layout\.tsx$/.test(f) && !/\((philosopher|together)\)/.test(f),
    );
    expect(others.length).toBeGreaterThanOrEqual(2);
    for (const f of others) expect(fs.readFileSync(f, "utf8")).not.toMatch(/sefaria/i);
    expect(read("src/components/RootShell.tsx")).not.toMatch(/sefaria/i);
  });
});

describe("Sefaria Linker: loading and options", () => {
  const component = read("src/components/sefaria/LinkerScript.tsx");

  it("loads the official v3 script with next/script lazyOnload", () => {
    expect(LINKER_SRC).toBe("https://www.sefaria.org/linker.v3.js");
    expect(component).toMatch(/from "next\/script"/);
    expect(component).toMatch(/strategy="lazyOnload"/);
    expect(component).not.toMatch(/dangerouslySetInnerHTML/);
  });

  it("uses a Hebrew interface and Hebrew texts, click popups, and no deprecated v3 options", () => {
    for (const has of [true, false]) {
      const o = linkerOptions(has) as Record<string, unknown>;
      expect(o.interfaceLang).toBe("hebrew");
      expect(o.contentLang).toBe("hebrew");
      expect(o.mode).toBe("popup-click");
      for (const k of ["selector", "excludeFromTracking", "parenthesesOnly", "quotationOnly", "debug"]) expect(o).not.toHaveProperty(k);
    }
  });

  it("scopes to the body containers: everything that neither is, sits in, nor contains one is excluded", () => {
    expect(BODY_SELECTORS).toEqual([".read-body", ".bt-prose", ".item-body"]);
    expect(linkerOptions(true).excludeFromLinking).toBe(EXCLUDE_WITH_HAS);
    for (const s of BODY_SELECTORS) {
      expect(EXCLUDE_WITH_HAS).toContain(`:not(:has(`);
      expect(EXCLUDE_WITH_HAS).toContain(s);
    }
    expect(linkerOptions(false).excludeFromLinking).toBe(EXCLUDE_FALLBACK);
    for (const region of ["header", "nav", "footer"]) expect(EXCLUDE_FALLBACK.split(/,\s*/)).toContain(region);
  });

  it("links only when a body container is on the page, and removes the old popup before re-linking", () => {
    expect(component).toMatch(/BODY_SELECTORS\.join/);
    expect(component).toMatch(/#sefaria-popup"\)\.forEach\(\(el\) => el\.remove\(\)\)/);
  });
});

describe("Sefaria Linker: CSP", () => {
  const config = read("next.config.ts");
  const csp = config.slice(config.indexOf("const cspReportOnly"), config.indexOf('].join("; ")'));
  const directive = (name: string) => csp.split("\n").find((l) => l.includes(`${name} `)) ?? "";

  it("allows exactly www.sefaria.org, in script-src and connect-src only", () => {
    expect(SEFARIA_ORIGIN).toBe("https://www.sefaria.org");
    expect(directive("script-src")).toContain("${SEFARIA_ORIGIN}");
    expect(directive("connect-src")).toContain("${SEFARIA_ORIGIN}");
    for (const d of ["img-src", "style-src", "font-src", "default-src"]) expect(directive(d)).not.toMatch(/sefaria/i);
    // frame-src exists for the youtube-nocookie body embeds (2026-11-03); the Linker still needs no frame
    expect(csp.match(/frame-src[^"]*/)?.[0] ?? "").not.toMatch(/sefaria/i);
    expect(csp).not.toMatch(/\*\.sefaria/);
    expect(config.match(/sefaria\.org/g) ?? []).toEqual([]); // the host comes from the one constant, never a literal
  });
});

describe("Sefaria Linker: CSP for the popup", () => {
  const config = read("next.config.ts");
  const csp = config.slice(config.indexOf("const cspReportOnly"), config.indexOf('].join("; ")'));
  const directive = (name: string) => csp.split("\n").find((l) => l.includes(`${name} `)) ?? "";

  // r4 review H4-15: the popup's style @imports Google Fonts; without these two hosts every popup is reported.
  it("style-src allows the popup's font stylesheet and font-src its font files, from the one constant each", () => {
    expect(LINKER_STYLE_ORIGIN).toBe("https://fonts.googleapis.com");
    expect(LINKER_FONT_ORIGIN).toBe("https://fonts.gstatic.com");
    expect(directive("style-src")).toContain("${LINKER_STYLE_ORIGIN}");
    expect(directive("font-src")).toContain("${LINKER_FONT_ORIGIN}");
    expect(config).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
  });
});

describe("Sefaria Linker: privacy", () => {
  it("the privacy page says the philosopher and together pages load a script from Sefaria", () => {
    const md = read("content/pages/privacy.he.md");
    expect(md).toContain("## קישורים לספריא");
    expect(md).toContain("www.sefaria.org");
    expect(md).toMatch(/״פילוסוף״ ו״יחד״/);
  });
});

describe("Sefaria Linker: never next to an admin session (B6)", () => {
  const session = { user: { uid: "github:1001", githubId: "1001" } };

  it("is allowed for visitors, readers who are not the admin, and unconfigured sites; not for the admin", async () => {
    const { linkerAllowed } = await import("@/components/sefaria/gate");
    expect(linkerAllowed({ kind: "not-configured" })).toBe(true);
    expect(linkerAllowed({ kind: "signed-out" })).toBe(true);
    expect(linkerAllowed({ kind: "forbidden" })).toBe(true);
    expect(linkerAllowed({ kind: "ok", session })).toBe(false);
  });

  it.each(["(philosopher)", "(together)"])("%s layout is static: it renders <SefariaLinker /> and reads no cookies (r8 G4)", (g) => {
    const src = read(`src/app/${g}/layout.tsx`);
    expect(src).not.toMatch(/cookies\(|linkerAllowedForRequest/);
    expect(src).toMatch(/<SefariaLinker \/>/);
  });

  it("the client mounts the script only after /api/linker-gate says allowed, and that route runs the server check", () => {
    const client = read("src/components/sefaria/SefariaLinker.tsx");
    expect(client).toMatch(/fetch\("\/api\/linker-gate"/);
    expect(client).toMatch(/j\?\.allowed === true/);
    const route = read("src/app/api/linker-gate/route.ts");
    expect(route).toMatch(/await linkerAllowedForRequest\(\)/);
    expect(route).toMatch(/no-store/);
  });

  it("the request check reads the session cookie outside any try (Next's dynamic signal must not be swallowed)", () => {
    const src = read("src/components/sefaria/gate.ts");
    const fn = src.slice(src.indexOf("export async function linkerAllowedForRequest"));
    expect(fn.indexOf("await cookies()")).toBeGreaterThan(-1);
    expect(fn.indexOf("await cookies()")).toBeLessThan(fn.indexOf("try {"));
    expect(fn).toMatch(/linkerAllowed\(await adminGate\(\)\)/);
  });
});
