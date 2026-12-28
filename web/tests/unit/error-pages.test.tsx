// Per-mode error pages (404, 403, 500) and the admin's 403: texts, links that stay in the section, the pose fallback,
// the files each group must have, and the test-only 403 trigger (404 unless E2E_TEST_ROUTES=1).
import { existsSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ErrorView from "../../src/components/errors/ErrorView";
import { ERROR_CODES, ERROR_LINKS, ERROR_MODES, adminForbiddenCopy, errorCopy } from "../../src/components/errors/copy";
import { errorPose } from "../../src/components/errors/poses";
import { CHARACTER } from "../../src/components/guide/character-manifest";
import AdminBlocked from "../../src/components/admin/AdminBlocked";
import { testRoutesEnabled, triggerForbidden } from "../../src/lib/e2e-routes";

const web = process.cwd();
const hrefs = (html: string) => [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

describe("ErrorView", () => {
  for (const mode of ERROR_MODES) {
    for (const code of ERROR_CODES) {
      it(`${mode} ${code}: its text, a pose, and two links that stay in the section`, () => {
        const c = errorCopy(mode, code);
        const html = renderToStaticMarkup(<ErrorView mode={mode} code={code} onRetry={() => {}} />);
        expect(c.title.length).toBeGreaterThan(3);
        expect(c.line.length).toBeGreaterThan(3);
        expect(html).toContain(`data-error-mode="${mode}"`);
        expect(html).toContain(`data-error-code="${code}"`);
        expect(html).toContain(esc(c.label));
        expect(html).toContain(`>${esc(c.title)}<`);
        expect(html).toContain(esc(c.line));
        // fallback: until <mode>-<code>.webp exists the page shows the mode's own pose (home: the base)
        const pose = errorPose(`${mode}-${code}`);
        expect(html).toContain(`src="${pose.src}"`);
        if (!CHARACTER[`${mode}-${code}` as keyof typeof CHARACTER]) expect(pose.src).toBe((mode === "home" ? CHARACTER.base : CHARACTER[mode])!.src);
        // links: exactly the section's home and its list, never another mode
        expect(hrefs(html)).toEqual([ERROR_LINKS[mode].home, ERROR_LINKS[mode].latest]);
        if (mode !== "home") for (const h of hrefs(html)) expect(h.startsWith(`/${mode}/`)).toBe(true);
        // try again only on the 500 that was given reset()
        expect(html.includes(esc(c.retry))).toBe(code === "500");
        expect(html).not.toMatch(/stack|Error:|at \w+ \(/);
      });
    }
  }

  it("the developer pages are English, the others Hebrew", () => {
    for (const code of ERROR_CODES) {
      expect(errorCopy("developer", code).title).not.toMatch(/[֐-׿]/);
      for (const m of ["home", "philosopher", "together"] as const) expect(errorCopy(m, code).title).toMatch(/[֐-׿]/);
    }
    expect(errorCopy("developer", "500").retry).toBe("Try again");
    expect(errorCopy("together", "500").retry).toBe("לנסות שוב");
  });

  it("shows no digest by default and only a short reference when given one", () => {
    expect(renderToStaticMarkup(<ErrorView mode="together" code="500" />)).not.toContain("err-ref");
    const html = renderToStaticMarkup(<ErrorView mode="developer" code="500" digest="1234567890abcdef" />);
    expect(html).toContain("Reference: 1234567890");
    expect(html).not.toContain("abcdef");
  });

  it("a 500 without reset shows no button", () => {
    expect(renderToStaticMarkup(<ErrorView mode="philosopher" code="500" />)).not.toContain("<button");
  });
});

describe("the admin 403", () => {
  it("is generic: sign-out and back to the site, the admin pose, no role, path or reason", () => {
    const html = renderToStaticMarkup(<AdminBlocked gate={{ kind: "forbidden" }} />);
    const c = adminForbiddenCopy();
    expect(html).toContain(c.title);
    expect(html).toContain(c.line);
    expect(html).toContain(`src="${errorPose("admin-403").src}"`);
    expect(hrefs(html)).toEqual(["/api/auth/signout/", "/"]);
    expect(html).toContain("admin-bar");
    // the pose file is named admin-403.webp; no admin route, role or reason appears in the text or links
    expect(html.replace(/(src|href)="\/media\/character\/[^"]*"/g, "")).not.toMatch(/allowlist|GITHUB|\/admin/i);
  });
});

describe("the files each mode group needs", () => {
  for (const g of ["home", "developer", "philosopher", "together"]) {
    it(`(${g}) has not-found, error and forbidden`, () => {
      for (const f of ["not-found", "error", "forbidden"]) expect(existsSync(path.join(web, "src/app", `(${g})`, `${f}.tsx`)), `${g}/${f}`).toBe(true);
    });
  }
  it("has the global error page and the global 404", () => {
    expect(existsSync(path.join(web, "src/app/global-error.tsx"))).toBe(true);
    expect(existsSync(path.join(web, "src/app/global-not-found.tsx"))).toBe(true);
  });
});

describe("the test-only 403 trigger", () => {
  const notFoundDigest = "NEXT_HTTP_ERROR_FALLBACK;404";
  const digestOf = (fn: () => void) => {
    try {
      fn();
    } catch (e) {
      return (e as { digest?: string }).digest;
    }
  };
  it("is a 404 without E2E_TEST_ROUTES=1, and on Vercel even with it", () => {
    expect(testRoutesEnabled({})).toBe(false);
    expect(testRoutesEnabled({ E2E_TEST_ROUTES: "1", VERCEL: "1" })).toBe(false);
    expect(testRoutesEnabled({ E2E_TEST_ROUTES: "1" })).toBe(true);
    expect(digestOf(() => triggerForbidden({}))).toBe(notFoundDigest);
    expect(digestOf(() => triggerForbidden({ E2E_TEST_ROUTES: "1", VERCEL: "1" }))).toBe(notFoundDigest);
  });
  it("calls forbidden() when enabled (403 under authInterrupts)", () => {
    vi.stubEnv("__NEXT_EXPERIMENTAL_AUTH_INTERRUPTS", "true");
    expect(digestOf(() => triggerForbidden({ E2E_TEST_ROUTES: "1" }))).toBe("NEXT_HTTP_ERROR_FALLBACK;403");
    vi.unstubAllEnvs();
  });
  it("every mode group has a trigger page that 404s in this environment", async () => {
    vi.stubEnv("E2E_TEST_ROUTES", "");
    for (const p of ["(home)", "(developer)/developer", "(philosopher)/philosopher", "(together)/together"]) {
      const file = path.join(web, "src/app", p, "e2e-forbidden/page.tsx");
      expect(existsSync(file), p).toBe(true);
      const { default: Page } = await import(file);
      expect(digestOf(() => Page()), p).toBe(notFoundDigest);
    }
    vi.unstubAllEnvs();
  });
});

describe("global 404 mode from the requested path", () => {
  it("maps a section's first segment to its mode, anything else to home", async () => {
    const { errorModeOfPath } = await import("@/components/errors/copy");
    expect(errorModeOfPath("/philosopher/no-such/")).toBe("philosopher");
    expect(errorModeOfPath("/developer/blog/nope/")).toBe("developer");
    expect(errorModeOfPath("/together/zzz/")).toBe("together");
    expect(errorModeOfPath("/nowhere/")).toBe("home");
    expect(errorModeOfPath(null)).toBe("home");
  });
});
