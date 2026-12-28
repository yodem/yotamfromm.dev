import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

// Every /admin page and /api/admin route sits behind the NextAuth GitHub allowlist (one user, ADMIN_GITHUB_ID).
// Signed out: pages redirect to sign-in, APIs answer 401. Signed in as someone else: 403. Not configured: 503 / notice.
const session = vi.hoisted(() => ({ current: null as null | { user: { uid: string; githubId?: string; name?: string | null } } }));
vi.mock("@/lib/session", () => ({ getSession: async () => session.current }));
vi.mock("@/lib/items", () => ({ getItems: () => [], getPublished: () => [], getItem: () => undefined, registeredTags: () => null, unregisteredTags: () => [] }));
// The topics screen's client forms call useRouter(); a static render has no mounted app router, so give it a stub.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} }),
}));

const ADMIN = { user: { uid: "stub:1001", githubId: "1001", name: "Yotam" } };
const OTHER = { user: { uid: "stub:2002", githubId: "2002", name: "Someone" } };

const g = globalThis as unknown as { __commentStore?: unknown; __newsletterStore?: unknown };

beforeEach(() => {
  vi.resetModules();
  delete g.__commentStore;
  delete g.__newsletterStore;
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("ADMIN_GITHUB_ID", "1001");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("CONTENT_DIR", "/nonexistent-content-dir");
  vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("network must not be used"))));
  session.current = null;
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

type PageModule = { default: (props: { searchParams: Promise<Record<string, string>> }) => Promise<React.ReactElement> };
const withParams = async (mod: Promise<unknown>, params: Record<string, string>): Promise<PageModule> => {
  const m = (await mod) as { default: (props: unknown) => Promise<React.ReactElement> };
  return { default: (p) => m.default({ ...p, params: Promise.resolve(params) }) };
};
const PAGES: [string, () => Promise<PageModule>][] = [
  ["/admin/", () => import("@/app/admin/page") as Promise<PageModule>],
  ["/admin/content/", () => import("@/app/admin/content/page") as Promise<PageModule>],
  ["/admin/content/item/", () => import("@/app/admin/content/item/page") as Promise<PageModule>],
  // R6 G23: the Content Manager's collection pages take their route params.
  ["/admin/content/articles/", () => withParams(import("@/app/admin/content/[collection]/page"), { collection: "articles" })],
  ["/admin/content/articles/new/", () => withParams(import("@/app/admin/content/[collection]/new/page"), { collection: "articles" })],
  ["/admin/content/articles/some-slug/", () => withParams(import("@/app/admin/content/[collection]/[id]/page"), { collection: "articles", id: "some-slug" })],
  ["/admin/comments/", () => import("@/app/admin/comments/page") as Promise<PageModule>],
  ["/admin/newsletter/", () => import("@/app/admin/newsletter/page") as Promise<PageModule>],
  ["/admin/topics/", () => import("@/app/admin/topics/page") as Promise<PageModule>],
  ["/admin/runs/", () => import("@/app/admin/runs/page") as Promise<PageModule>],
  ["/admin/analytics/", () => import("@/app/admin/analytics/page") as Promise<PageModule>],
];
const props = { searchParams: Promise.resolve({}) };

async function thrown(p: Promise<unknown>): Promise<{ digest?: string } | undefined> {
  try {
    await p;
    return undefined;
  } catch (e) {
    return e as { digest?: string };
  }
}

describe("decideAdmin (the one decision)", () => {
  it("covers the four outcomes", async () => {
    const { decideAdmin } = await import("@/lib/admin-guard");
    expect(decideAdmin(false, ADMIN).kind).toBe("not-configured");
    expect(decideAdmin(true, null).kind).toBe("signed-out");
    expect(decideAdmin(true, OTHER).kind).toBe("forbidden");
    expect(decideAdmin(true, { user: { uid: "google:1001" } }).kind).toBe("forbidden"); // a Google account never matches
    expect(decideAdmin(true, ADMIN)).toEqual({ kind: "ok", session: ADMIN });
  });

  it("the sign-in URL only ever carries a same-site callback path", async () => {
    const { signInUrl } = await import("@/lib/admin-guard");
    expect(signInUrl("/admin/comments/")).toBe("/api/auth/signin/?callbackUrl=%2Fadmin%2Fcomments%2F");
    expect(signInUrl("//evil.example/")).toBe("/api/auth/signin/?callbackUrl=%2F");
  });
});

describe("admin pages", () => {
  it.each(PAGES)("%s redirects a signed-out visitor to sign-in", async (path, load) => {
    const { default: Page } = await load();
    const err = await thrown(Page(props));
    expect(err?.digest, path).toMatch(/^NEXT_REDIRECT;/);
    expect(err?.digest).toContain(`/api/auth/signin/?callbackUrl=${encodeURIComponent(path)}`);
  });

  it.each(PAGES)("%s answers a real 403 (forbidden()) to a signed-in non-admin, before any admin content", async (path, load) => {
    session.current = OTHER;
    // next.config.ts sets experimental.authInterrupts; Next exposes it to forbidden() through this build-time env.
    vi.stubEnv("__NEXT_EXPERIMENTAL_AUTH_INTERRUPTS", "true");
    const { default: Page } = await load();
    const err = await thrown(Page(props));
    expect(err?.digest, path).toBe("NEXT_HTTP_ERROR_FALLBACK;403");
  });

  it("the 403 view (app/admin/forbidden.tsx) is Hebrew, offers sign-out, and shows no admin content", async () => {
    const { default: Forbidden } = await import("@/app/admin/forbidden");
    const html = renderToStaticMarkup(Forbidden());
    expect(html).toContain("אין הרשאה");
    expect(html).not.toMatch(/data-admin-nav/);
    expect(html).toContain("/api/auth/signout");
  });

  it.each(PAGES)("%s renders for the allowlisted admin", async (path, load) => {
    session.current = ADMIN;
    const { default: Page } = await load();
    const html = renderToStaticMarkup(await Page(props));
    expect(html, path).toMatch(/data-admin-nav/);
    expect(html).not.toContain("אין הרשאה");
  });

  it("with admin not configured, a page shows a notice instead of redirecting to a sign-in that cannot work", async () => {
    vi.stubEnv("ADMIN_GITHUB_ID", "");
    const { default: Page } = await import("@/app/admin/page");
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain("לא הוגדר");
  });

  it("an unknown /admin path: signed out → sign-in redirect; admin → 404", async () => {
    const { default: Unknown } = await import("@/app/admin/[...rest]/page");
    const props = { params: Promise.resolve({ rest: ["nope"] }) };
    expect((await thrown(Unknown(props)))?.digest).toMatch(/^NEXT_REDIRECT;.*callbackUrl=%2Fadmin%2Fnope%2F/);
    session.current = ADMIN;
    expect((await thrown(Unknown(props)))?.digest).toMatch(/NEXT_HTTP_ERROR_FALLBACK;404/);
  });
});

describe("admin API routes", () => {
  const req = (path: string, method: string) =>
    new Request(`http://localhost${path}`, {
      method,
      headers: { host: "localhost", origin: "http://localhost", "content-type": "application/json" },
      body: method === "GET" ? undefined : "{}",
    });
  type Handler = (r: Request, ctx: { params: Promise<Record<string, unknown>> }) => Promise<Response>;
  const CALLS: [string, string, () => Promise<Record<string, unknown>>, Record<string, unknown>][] = [
    ["DELETE", "/api/admin/comments/1/", () => import("@/app/api/admin/comments/[id]/route"), { id: "1" }],
    ["GET", "/api/admin/comments/1/", () => import("@/app/api/admin/comments/[id]/route"), { id: "1" }],
    ["POST", "/api/admin/items/", () => import("@/app/api/admin/items/route"), {}],
    ["POST", "/api/admin/cms/bulk/", () => import("@/app/api/admin/cms/bulk/route"), {}],
    ["GET", "/api/admin/cms/list/", () => import("@/app/api/admin/cms/list/route"), {}],
    ["POST", "/api/admin/newsletter/", () => import("@/app/api/admin/newsletter/route"), {}],
    ["GET", "/api/admin/topics/", () => import("@/app/api/admin/topics/route"), {}],
    ["POST", "/api/admin/topics/", () => import("@/app/api/admin/topics/route"), {}],
    ["PATCH", "/api/admin/topics/x/", () => import("@/app/api/admin/topics/[id]/route"), { id: "x" }],
    ["GET", "/api/admin/analytics/summary/", () => import("@/app/api/admin/analytics/summary/route"), {}],
    ["POST", "/api/pipeline/admin/", () => import("@/app/api/pipeline/admin/route"), {}],
    ["GET", "/api/admin/nope/", () => import("@/app/api/admin/[...rest]/route"), { rest: ["nope"] }],
  ];
  const call = async ([method, path, load, params]: (typeof CALLS)[number]) => {
    const mod = await load();
    return (mod[method] as Handler)(req(path, method), { params: Promise.resolve(params) });
  };

  it.each(CALLS)("%s %s answers 401 when signed out", async (...c) => {
    const res = await call(c);
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "unauthorized" });
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it.each(CALLS)("%s %s answers 403 to a non-allowlisted user", async (...c) => {
    session.current = OTHER;
    const res = await call(c);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "forbidden" });
  });

  it("an unknown admin API path is 404 for the admin", async () => {
    session.current = ADMIN;
    const res = await call(CALLS[CALLS.length - 1]);
    expect(res.status).toBe(404);
  });

  it("with admin not configured, every admin API answers 503", async () => {
    vi.stubEnv("ADMIN_GITHUB_ID", "");
    for (const c of CALLS) expect((await call(c)).status, `${c[0]} ${c[1]}`).toBe(503);
  });
});
