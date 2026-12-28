// G23: the Content Manager pages. The sidebar lists every collection from the registry; a list view renders its
// filters, sortable headers, status chips, the bulk bar with CSRF, and labels on every control; non-admins get 403
// before any content; an unknown collection is a 404 for the admin only.
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { COLLECTIONS } from "@/lib/cms/collections";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

const session = vi.hoisted(() => ({ current: null as null | { user: { uid: string; githubId?: string; name?: string | null } } }));
vi.mock("@/lib/session", () => ({ getSession: async () => session.current }));

const ADMIN = { user: { uid: "stub:1001", githubId: "1001", name: "Yotam" } };
const OTHER = { user: { uid: "stub:2002", githubId: "2002", name: "Someone" } };

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("ADMIN_GITHUB_ID", "1001");
  session.current = ADMIN;
});
afterEach(() => vi.unstubAllEnvs());

const thrown = async (p: Promise<unknown>) => {
  try {
    await p;
    return null;
  } catch (e) {
    return e as { digest?: string };
  }
};

const render = async (collection: string, sp: Record<string, string> = {}) => {
  const { default: Page } = await import("@/app/admin/content/[collection]/page");
  return renderToStaticMarkup(await Page({ params: Promise.resolve({ collection }), searchParams: Promise.resolve(sp) }));
};

describe("/admin/content/<collection>/", () => {
  it("the sidebar links every collection and marks the current one", async () => {
    const html = await render("articles");
    // next/link drops the trailing slash outside a Next build (trailingSlash lives in next.config).
    for (const c of COLLECTIONS) expect(html).toMatch(new RegExp(`href="/admin/content/${c.key}/?"`));
    const current = [...html.matchAll(/<a [^>]*aria-current="page"[^>]*>/g)].map((m) => m[0]);
    expect(current).toHaveLength(1);
    expect(current[0]).toMatch(/href="\/admin\/content\/articles\/?"/);
    expect(html).toMatch(/data-admin-nav/);
  });

  it("an item list has search, filters, sortable headers, chips, the bulk bar and a CSRF token", async () => {
    const html = await render("philosopher-posts", { sort: "title", dir: "asc" });
    expect(html).toContain('role="search"');
    expect(html).toContain('name="q"');
    for (const f of ["type", "status", "category", "series", "from", "to"]) expect(html).toContain(`name="${f}"`);
    expect(html).toContain('aria-sort="ascending"');
    expect(html).toContain('class="cms-chip"');
    expect(html).toMatch(/name="csrf" value="[0-9a-f]{64}"/);
    expect(html).toContain('action="/api/admin/cms/bulk/"');
    expect(html).toContain('name="id"');
    // Every form control has a label (for= or aria-label).
    for (const m of html.matchAll(/<(input|select)\b([^>]*)>/g)) {
      const attrs = m[2];
      if (/type="hidden"/.test(attrs)) continue;
      const id = /\bid="([^"]+)"/.exec(attrs)?.[1];
      expect(Boolean(/aria-label="/.test(attrs) || (id && html.includes(`for="${id}"`))), attrs).toBe(true);
    }
    expect(html).not.toMatch(/offset=|page=\d/);
  });

  it("read-only collections show no bulk bar", async () => {
    const html = await render("tags");
    expect(html).not.toContain('action="/api/admin/cms/bulk/"');
  });

  it("a signed-in non-admin gets a 403 before any content; an unknown collection 404s for the admin", async () => {
    session.current = OTHER;
    vi.stubEnv("__NEXT_EXPERIMENTAL_AUTH_INTERRUPTS", "true");
    expect((await thrown(render("articles")))?.digest).toBe("NEXT_HTTP_ERROR_FALLBACK;403");
    expect((await thrown(render("nope")))?.digest).toBe("NEXT_HTTP_ERROR_FALLBACK;403");
    session.current = ADMIN;
    expect((await thrown(render("nope")))?.digest).toBe("NEXT_HTTP_ERROR_FALLBACK;404");
  });
});

describe("/admin/content/ (Content Manager front page)", () => {
  it("lists every collection with counts and the recently changed entries", async () => {
    const { default: Page } = await import("@/app/admin/content/page");
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    for (const c of COLLECTIONS) expect(html).toContain(c.label);
    expect(html).toContain('id="cms-recent"');
    expect(html).toMatch(/\/admin\/content\/[a-z-]+\/[a-z0-9-]+\/?"/); // an entry link: /admin/content/<collection>/<slug>/
  });
});
