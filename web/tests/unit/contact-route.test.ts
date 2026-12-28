import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.stubEnv("RESEND_API_KEY", "re_test_key_not_real");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("finding 3: contact stays awaited but bounded", () => {
  it("answers 502 send_failed within the timeout when Resend stalls, instead of hanging", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => {})));
    const { POST } = await import("../../src/app/api/contact/route");
    const req = new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { host: "localhost", origin: "http://localhost", "content-type": "application/json", "x-forwarded-for": "198.51.100.9" },
      body: JSON.stringify({ name: "Ada", email: "ada@example.com", message: "Hello there, a real message." }),
    });
    let res: Response | undefined;
    const p = POST(req).then((r) => (res = r));
    await vi.advanceTimersByTimeAsync(5_100);
    await p;
    expect(res!.status).toBe(502);
    expect(await res!.json()).toEqual({ error: "send_failed" });
  });
});

const form = (fields: Record<string, string>, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api/contact/", {
    method: "POST",
    headers: {
      host: "localhost",
      origin: "http://localhost",
      "content-type": "application/x-www-form-urlencoded",
      "x-forwarded-for": "198.51.100.20",
      ...headers,
    },
    body: new URLSearchParams(fields).toString(),
  });
const ok = { name: "Ada", email: "ada@example.com", message: "Hello there, a real message.", organisation: "", website: "", locale: "en" };

describe("finding 1: native HTML form post (no JavaScript) answers a 303 back to the page", () => {
  it("sends the mail and redirects to /contact/?sent=1#contact-sent", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = await import("../../src/app/api/contact/route");
    const res = await POST(form(ok));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/contact/?sent=1#contact-sent");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("always redirects to the fixed same-site contact page, whatever the form posts (no open redirect)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 200 })));
    const { POST } = await import("../../src/app/api/contact/route");
    expect((await POST(form({ ...ok, locale: "he" }, { "x-forwarded-for": "198.51.100.21" }))).headers.get("location")).toBe("/contact/?sent=1#contact-sent");
    const evil = await POST(form({ ...ok, locale: "//evil.example", }, { "x-forwarded-for": "198.51.100.22" }));
    expect(evil.headers.get("location")).toBe("/contact/?sent=1#contact-sent");
  });

  it("applies the same validation: an invalid form redirects to #contact-invalid and sends nothing", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = await import("../../src/app/api/contact/route");
    const res = await POST(form({ ...ok, email: "not-an-email" }));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/contact/?error=invalid#contact-invalid");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("applies the honeypot: a filled website field sends nothing", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = await import("../../src/app/api/contact/route");
    const res = await POST(form({ ...ok, website: "http://spam.example" }));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).not.toContain("contact-sent");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("applies the same rate limit (4th post from one IP redirects to #contact-rate-limited)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 200 })));
    const { POST } = await import("../../src/app/api/contact/route");
    const h = { "x-forwarded-for": "198.51.100.30" };
    for (let i = 0; i < 3; i++) expect((await POST(form(ok, h))).headers.get("location")).toContain("#contact-sent");
    const res = await POST(form(ok, h));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/contact/?error=rate-limited#contact-rate-limited");
  });

  it("redirects to #contact-failed when Resend refuses", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    const { POST } = await import("../../src/app/api/contact/route");
    const res = await POST(form(ok, { "x-forwarded-for": "198.51.100.40" }));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/contact/?error=failed#contact-failed");
  });

  it("refuses a cross-origin form post with 403 and sends nothing", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = await import("../../src/app/api/contact/route");
    const res = await POST(form(ok, { origin: "http://evil.example" }));
    expect(res.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("unconfigured (no Resend): a form post redirects to #contact-unavailable, a JSON post still gets 503 {configured:false}", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const { POST } = await import("../../src/app/api/contact/route");
    const res = await POST(form(ok));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/contact/?error=unavailable#contact-unavailable");
    const jsonRes = await POST(
      new Request("http://localhost/api/contact/", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }),
    );
    expect(jsonRes.status).toBe(503);
    expect(await jsonRes.json()).toEqual({ configured: false });
  });

  it("the JSON branch is unchanged (still 400 invalid on a bad body)", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const { POST } = await import("../../src/app/api/contact/route");
    const res = await POST(
      new Request("http://localhost/api/contact/", {
        method: "POST",
        headers: { host: "localhost", origin: "http://localhost", "content-type": "application/json" },
        body: JSON.stringify({ name: "" }),
      }),
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid" });
  });
});
