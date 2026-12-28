import { afterEach, beforeEach, describe, expect, it as vitestIt, vi } from "vitest";
// PGlite (WASM Postgres) cold-starts slowly when many test files load it in parallel.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });


// Route-level tests against the stub world: E2E_STUB=1 gives PGlite and the in-memory mail stub. No key, no network.
const g = globalThis as unknown as { __newsletterStore?: unknown; __mailOutbox?: unknown[]; __subscribeHits?: unknown };

// R8 (2026-10-23): Vitest does not stop a test it timed out. That test's remaining requests used to run against the
// NEXT test's fresh globalThis store, mail outbox and rate-limit map, and failed it with a misleading count (6 mails
// where the cap is 3; 2 comments where 1 was stored). Each test body is tracked here, and the next test's setup
// first waits for it to settle, so a timeout is reported as the timeout it is and never leaks into another test.
let lastBody: Promise<unknown> = Promise.resolve();
function it(name: string, fn: () => Promise<void>) {
  vitestIt(name, () => {
    const body = fn();
    lastBody = body.catch(() => {});
    return body;
  });
}

beforeEach(async () => {
  await lastBody;
  vi.resetModules();
  delete g.__newsletterStore;
  delete g.__mailOutbox;
  delete g.__subscribeHits;
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("RESEND_SEGMENT_ID", "");
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("SITE_URL", "http://localhost");
  vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("network must not be used"))));
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(async () => {
  await lastBody; // clean up only once the body (even a timed-out one) has stopped
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const headers = (ip: string, extra: Record<string, string> = {}) => ({
  host: "localhost",
  origin: "http://localhost",
  "content-type": "application/json",
  "x-forwarded-for": ip,
  ...extra,
});
const subscribeReq = (email: string, ip = "198.51.100.1", extra: Record<string, string> = {}, body?: unknown) =>
  new Request("http://localhost/api/newsletter/subscribe/", {
    method: "POST",
    headers: headers(ip, extra),
    body: JSON.stringify(body ?? { email }),
  });

async function outbox() {
  const { stubOutbox } = await import("../../src/lib/email");
  return stubOutbox();
}
const tokenIn = (text: string, path: string) => {
  const m = text.match(new RegExp(`${path}\\?token=([A-Za-z0-9_.-]+)`));
  if (!m) throw new Error(`no ${path} link in mail`);
  return m[1];
};

describe("POST /api/newsletter/subscribe", () => {
  it("accepts an address, makes it active at once and sends one welcome mail with its own unsubscribe link", async () => {
    const { POST } = await import("../../src/app/api/newsletter/subscribe/route");
    const res = await POST(subscribeReq("Reader@Example.com"));
    expect(res.status).toBe(202);
    const mails = await outbox();
    expect(mails).toHaveLength(1);
    expect(mails[0].to).toEqual(["reader@example.com"]);
    expect(mails[0].subject).toContain("ברוכים הבאים לניוזלטר");
    expect(mails[0].text).not.toContain("/api/newsletter/confirm/");
    const unsub = tokenIn(mails[0].text, "/api/newsletter/unsubscribe/");
    expect(mails[0].headers?.["List-Unsubscribe"]).toContain(unsub);
    const { getNewsletterStore } = await import("../../src/lib/newsletter/store");
    expect((await (await getNewsletterStore())!.listRecipients()).map((r) => r.email)).toEqual(["reader@example.com"]);
  });

  it("answers the same for an address that is already active, and sends it nothing (no enumeration)", async () => {
    const sub = await import("../../src/app/api/newsletter/subscribe/route");
    const first = await sub.POST(subscribeReq("a@example.com", "198.51.100.2"));
    const before = (await outbox()).length;
    expect(before).toBe(1);
    const res = await sub.POST(subscribeReq("a@example.com", "198.51.100.3"));
    expect(res.status).toBe(first.status);
    expect(await res.json()).toEqual(await first.json());
    expect((await outbox()).length).toBe(before);
  });

  it("rejects an invalid address with a field error", async () => {
    const { POST } = await import("../../src/app/api/newsletter/subscribe/route");
    const res = await POST(subscribeReq("not-an-email"));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid", field: "email" });
  });

  it("rejects unknown fields (explicit allowlist)", async () => {
    const { POST } = await import("../../src/app/api/newsletter/subscribe/route");
    const res = await POST(subscribeReq("", "198.51.100.4", {}, { email: "a@example.com", status: "active" }));
    expect(res.status).toBe(400);
  });

  it("drops a filled honeypot and sends nothing", async () => {
    const { POST } = await import("../../src/app/api/newsletter/subscribe/route");
    const res = await POST(subscribeReq("", "198.51.100.5", {}, { email: "a@example.com", website: "x" }));
    expect(res.status).toBe(400);
    expect(await outbox()).toHaveLength(0);
  });

  it("refuses a cross-origin post", async () => {
    const { POST } = await import("../../src/app/api/newsletter/subscribe/route");
    const res = await POST(subscribeReq("a@example.com", "198.51.100.6", { origin: "https://evil.example" }));
    expect(res.status).toBe(403);
    expect(await outbox()).toHaveLength(0);
  });

  it("rate-limits per IP: the fourth request in ten minutes is 429", async () => {
    const { POST } = await import("../../src/app/api/newsletter/subscribe/route");
    for (let i = 0; i < 3; i++) expect((await POST(subscribeReq(`r${i}@example.com`, "198.51.100.7"))).status).toBe(202);
    const res = await POST(subscribeReq("r9@example.com", "198.51.100.7"));
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBeTruthy();
  });

  it("six subscribes of one address from six IPs send exactly one welcome, and every answer is the same", async () => {
    const { POST } = await import("../../src/app/api/newsletter/subscribe/route");
    for (let i = 0; i < 6; i++) expect((await POST(subscribeReq("victim@example.com", `203.0.113.${i}`))).status).toBe(202);
    expect((await outbox()).filter((m) => m.to.includes("victim@example.com"))).toHaveLength(1);
  });

  it("a native form post redirects back to a same-site path with the outcome in the hash", async () => {
    const { POST } = await import("../../src/app/api/newsletter/subscribe/route");
    const res = await POST(
      new Request("http://localhost/api/newsletter/subscribe/", {
        method: "POST",
        headers: { ...headers("198.51.100.8"), "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ email: "f@example.com", website: "", return: "//evil.example/x" }).toString(),
      }),
    );
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/#subscribe-sent");
  });
});

describe("confirm (links mailed before single opt-in keep working)", () => {
  /** A pending subscriber with one outstanding confirmation token, as the old double opt-in left them. */
  async function subscribedToken(email = "c@example.com") {
    const { getNewsletterStore } = await import("../../src/lib/newsletter/store");
    const { hashToken, newToken } = await import("../../src/lib/newsletter/tokens");
    const store = (await getNewsletterStore())!;
    const s = await store.upsertPending(email);
    const token = newToken();
    await store.issueConfirmToken(s.id, hashToken(token), new Date(Date.now() + 48 * 3_600_000));
    return token;
  }

  it("GET does not consume the token (mail scanners prefetch links); it answers a page with a POST form", async () => {
    const token = await subscribedToken();
    const { GET, POST } = await import("../../src/app/api/newsletter/confirm/route");
    const page = await GET(new Request(`http://localhost/api/newsletter/confirm/?token=${token}`));
    expect(page.status).toBe(200);
    const html = await page.text();
    expect(html).toContain('dir="rtl"');
    expect(html).toMatch(/<form[^>]*method="post"/);
    const res = await POST(new Request(`http://localhost/api/newsletter/confirm/?token=${token}`, { method: "POST" }));
    expect(res.status).toBe(200);
  });

  it("a successful confirm page carries the subscriber's own unsubscribe link, which unsubscribes; a failed one has none", async () => {
    const token = await subscribedToken();
    const { POST } = await import("../../src/app/api/newsletter/confirm/route");
    const url = `http://localhost/api/newsletter/confirm/?token=${token}`;
    const html = await (await POST(new Request(url, { method: "POST" }))).text();
    const leave = html.match(/href="(http:\/\/localhost\/api\/newsletter\/unsubscribe\/\?token=[^"]+)"/)?.[1];
    expect(leave).toBeTruthy();
    const replay = await (await POST(new Request(url, { method: "POST" }))).text();
    expect(replay).not.toContain("/api/newsletter/unsubscribe/");
    const unsub = await import("../../src/app/api/newsletter/unsubscribe/route");
    const res = await unsub.POST(new Request(leave!.replace(/&amp;/g, "&"), { method: "POST" }));
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("הוסרתם מהרשימה");
  });

  it("token replay is rejected", async () => {
    const token = await subscribedToken();
    const { POST } = await import("../../src/app/api/newsletter/confirm/route");
    const url = `http://localhost/api/newsletter/confirm/?token=${token}`;
    expect((await POST(new Request(url, { method: "POST" }))).status).toBe(200);
    expect((await POST(new Request(url, { method: "POST" }))).status).toBe(409);
  });

  it("an expired token is rejected with 410", async () => {
    const token = await subscribedToken();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 49 * 3_600_000);
    try {
      const { POST } = await import("../../src/app/api/newsletter/confirm/route");
      const res = await POST(new Request(`http://localhost/api/newsletter/confirm/?token=${token}`, { method: "POST" }));
      expect(res.status).toBe(410);
    } finally {
      vi.useRealTimers();
    }
  });

  it("a garbage token is 400", async () => {
    const { POST } = await import("../../src/app/api/newsletter/confirm/route");
    expect((await POST(new Request("http://localhost/api/newsletter/confirm/?token=nope", { method: "POST" }))).status).toBe(400);
  });
});

describe("unsubscribe", () => {
  it("RFC 8058 one-click POST from a mail provider (no Origin of ours) unsubscribes; repeating is fine", async () => {
    const { getNewsletterStore } = await import("../../src/lib/newsletter/store");
    const { unsubscribeToken } = await import("../../src/lib/newsletter/tokens");
    const { newsletterSecret } = await import("../../src/lib/newsletter/config");
    const store = (await getNewsletterStore())!;
    const s = await store.upsertPending("u@example.com");
    const { POST, GET } = await import("../../src/app/api/newsletter/unsubscribe/route");
    const url = `http://localhost/api/newsletter/unsubscribe/?token=${unsubscribeToken(newsletterSecret()!, s.id)}`;
    const oneClick = () =>
      POST(
        new Request(url, {
          method: "POST",
          headers: { origin: "https://mail.provider.example", "content-type": "application/x-www-form-urlencoded" },
          body: "List-Unsubscribe=One-Click",
        }),
      );
    expect((await oneClick()).status).toBe(200);
    expect((await store.get(s.id))?.status).toBe("unsubscribed");
    expect((await oneClick()).status).toBe(200);
    // GET only shows the button; it never changes state
    expect((await GET(new Request(url))).status).toBe(200);
  });

  it("a forged token is rejected", async () => {
    const { POST } = await import("../../src/app/api/newsletter/unsubscribe/route");
    const res = await POST(new Request("http://localhost/api/newsletter/unsubscribe/?token=1.forged", { method: "POST" }));
    expect(res.status).toBe(400);
  });
});
