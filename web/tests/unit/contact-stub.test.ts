import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const g = globalThis as unknown as { __mailOutbox?: unknown[]; __contactHits?: unknown };

beforeEach(() => {
  vi.resetModules();
  delete g.__mailOutbox;
  delete g.__contactHits;
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("VERCEL", "");
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const req = () =>
  new Request("http://localhost/api/contact/", {
    method: "POST",
    headers: { host: "localhost", origin: "http://localhost", "content-type": "application/json", "x-forwarded-for": "198.51.100.77" },
    body: JSON.stringify({ name: "Ada", email: "ada@example.com", message: "Hello there, a real message." }),
  });

describe("contact through the mail seam", () => {
  it("uses the stub when there is no key (local/test): recorded, never fetched", async () => {
    vi.stubEnv("E2E_STUB", "1");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = await import("../../src/app/api/contact/route");
    const res = await POST(req());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ sent: true });
    expect(fetchMock).not.toHaveBeenCalled();
    const { stubOutbox } = await import("../../src/lib/email");
    const mails = stubOutbox();
    expect(mails).toHaveLength(1);
    expect(mails[0].replyTo).toBe("ada@example.com");
    expect(mails[0].text).toContain("Hello there");
  });

  it("on a real deployment with no key there is no stub: 503 not configured, so the page shows the address instead", async () => {
    vi.stubEnv("E2E_STUB", "1");
    vi.stubEnv("VERCEL", "1");
    const { POST } = await import("../../src/app/api/contact/route");
    expect((await POST(req())).status).toBe(503);
  });

  it("the stub logs no address and no body", async () => {
    vi.stubEnv("E2E_STUB", "1");
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    const { POST } = await import("../../src/app/api/contact/route");
    await POST(req());
    const logged = log.mock.calls.flat().join(" ");
    expect(logged).not.toContain("ada@example.com");
    expect(logged).not.toContain("Hello there");
  });

  it("with a key, the seam picks Resend", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key_not_real");
    const { getMailer } = await import("../../src/lib/email");
    expect(getMailer()?.kind).toBe("resend");
  });

  it("without a key and without the stub flag, there is no mailer", async () => {
    vi.stubEnv("E2E_STUB", "");
    const { getMailer } = await import("../../src/lib/email");
    expect(getMailer()).toBeNull();
  });
});
