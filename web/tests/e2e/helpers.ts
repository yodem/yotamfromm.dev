import { expect, type APIRequestContext, type BrowserContext, type Page } from "@playwright/test";
import { E2E_PUBLISHED } from "./published";

// The stub server's published philosopher post (published.ts): comments run against it.
const POST = E2E_PUBLISHED.find((x) => x.mode === "philosopher" && x.type === "post")!;
export const POST_URL = `/philosopher/posts/${POST.slug}/`;
export const POST_SLUG = POST.slug;
export const POST_MODE = POST.mode;
/** The stub server's published philosopher article (with chapters). */
export const ARTICLE_SLUG = E2E_PUBLISHED.find((x) => x.mode === "philosopher" && x.type === "article")!.slug;

/** Signs the given context in as a stub user (Credentials stand-in; exists only on the stub server). */
export async function signInStub(request: APIRequestContext, userId: string) {
  // The first request of a fresh context can meet a keep-alive socket the busy stub server just closed (ECONNRESET);
  // a GET is safe to repeat, so retry it once. Nothing else is retried: a failed sign-in still fails the test.
  const csrf = await request.get("/api/auth/csrf/").catch(() => request.get("/api/auth/csrf/"));
  const { csrfToken } = await csrf.json();
  const res = await request.post("/api/auth/callback/stub/", {
    form: { csrfToken, userId, callbackUrl: "/", json: "true" },
    maxRedirects: 0,
  });
  expect([200, 302]).toContain(res.status());
  const session = await (await request.get("/api/auth/session/")).json();
  expect(session?.user?.githubId).toBe(userId);
}

let counter = 0;
/** A unique numeric stub id and IP per test, so tests do not share rate-limit buckets. */
export function uniqueUser(): { id: string; ip: string } {
  counter += 1;
  const n = (Date.now() % 1_000_000) * 100 + counter;
  return { id: String(300000000 + n), ip: `10.${(n >> 16) & 255}.${(n >> 8) & 255}.${n & 255}` };
}

/** Collects console errors and page errors for a page. */
export function watchConsole(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}

/** Posts an open (anonymous) v3 comment on the test post, from the given IP. */
export async function postComment(request: APIRequestContext, body: string, ip: string, extra: Record<string, unknown> = {}, headers: Record<string, string> = {}) {
  return request.post("/api/comments/", {
    headers: { "x-forwarded-for": ip, ...headers },
    data: { mode: POST_MODE, slug: POST_SLUG, name: "קורא", body, website: "", ...extra },
  });
}

export async function signedInPage(context: BrowserContext, userId: string, ip: string): Promise<Page> {
  await signInStub(context.request, userId);
  await context.setExtraHTTPHeaders({ "x-forwarded-for": ip });
  return context.newPage();
}

/** App alerts only (Next's route announcer also has role=alert). */
export const alertOf = (page: Page) => page.locator('[role="alert"]:not(#__next-route-announcer__)');

/**
 * A browser context with extraHTTPHeaders (the per-test x-forwarded-for) sends that header to Sefaria too, whose CORS
 * preflight rejects it, and the linker's fetch then fails as an uncaught rejection that watchConsole counts. These
 * specs are not about the linker (sefaria.spec is): serve its script empty, so the page makes no Sefaria calls.
 */
export async function stubSefaria(context: BrowserContext) {
  await context.route("https://www.sefaria.org/**", (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
}
