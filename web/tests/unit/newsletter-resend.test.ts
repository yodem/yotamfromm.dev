import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The production adapters, exercised against a mocked fetch only. The key below is not real; no request leaves.
beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("RESEND_API_KEY", "re_test_key_not_real");
  vi.stubEnv("NEWSLETTER_LIVE", "1"); // these tests exercise live-mode sends to subscribers
  vi.stubEnv("RESEND_SEGMENT_ID", "seg_test");
  vi.stubEnv("MAIL_FROM", "Site <news@site.example>");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

type Call = [string, RequestInit];
const ok = (body: unknown = { id: "x" }) => new Response(JSON.stringify(body), { status: 200 });

describe("Resend mailer", () => {
  it("POSTs /emails with custom headers, reply_to and an Idempotency-Key", async () => {
    const fetchMock = vi.fn(async () => ok());
    vi.stubGlobal("fetch", fetchMock);
    const { createResendMailer } = await import("../../src/lib/email");
    const sent = await createResendMailer("re_test_key_not_real").send({
      to: ["a@example.com"],
      subject: "s",
      text: "t",
      html: "<p>t</p>",
      replyTo: "r@example.com",
      headers: { "List-Unsubscribe": "<https://x/u>" },
      idempotencyKey: "digest-2026-W43-1",
    });
    expect(sent).toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as unknown as Call;
    expect(url).toBe("https://api.resend.com/emails");
    const h = init.headers as Record<string, string>;
    expect(h["Idempotency-Key"]).toBe("digest-2026-W43-1");
    const body = JSON.parse(String(init.body));
    expect(body).toMatchObject({ from: "Site <news@site.example>", to: ["a@example.com"], reply_to: "r@example.com" });
    expect(body.headers).toEqual({ "List-Unsubscribe": "<https://x/u>" });
  });
});

describe("Resend Broadcast sender (production digest adapter)", () => {
  it("creates and sends one broadcast to the segment, with Resend's unsubscribe placeholder", async () => {
    const fetchMock = vi.fn(async () => ok({ id: "b_1" }));
    vi.stubGlobal("fetch", fetchMock);
    const { resendBroadcastSender } = await import("../../src/lib/newsletter/sender");
    const sender = resendBroadcastSender("re_test_key_not_real", "seg_test");
    const n = await sender.sendDigest({
      week: "2026-W43",
      subject: "s",
      recipients: [{ id: 1, email: "a@example.com" }, { id: 2, email: "b@example.com" }],
      render: (u) => ({ html: `<a href="${u}">x</a>`, text: u }),
    });
    expect(n).toBe(2);
    const [url, init] = fetchMock.mock.calls[0] as unknown as Call;
    expect(url).toBe("https://api.resend.com/broadcasts");
    const body = JSON.parse(String(init.body));
    expect(body).toMatchObject({ segment_id: "seg_test", subject: "s", send: true });
    expect(body.html).toContain("{{{RESEND_UNSUBSCRIBE_URL}}}");
    expect((init.headers as Record<string, string>)["Idempotency-Key"]).toBe("digest-2026-W43");
  });

  it("a refused broadcast reports 0 sent", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 422 })));
    const { resendBroadcastSender } = await import("../../src/lib/newsletter/sender");
    const n = await resendBroadcastSender("k", "seg").sendDigest({
      week: "w", subject: "s", recipients: [{ id: 1, email: "a@example.com" }], render: () => ({ html: "", text: "" }),
    });
    expect(n).toBe(0);
  });

  it("syncs a confirmed address into the segment and an unsubscribed one out", async () => {
    const fetchMock = vi.fn(async () => ok());
    vi.stubGlobal("fetch", fetchMock);
    const { resendBroadcastSender } = await import("../../src/lib/newsletter/sender");
    const sender = resendBroadcastSender("k", "seg_test");
    await sender.syncContact!("a@example.com", true);
    await sender.syncContact!("a@example.com", false);
    const calls = fetchMock.mock.calls as unknown as Call[];
    expect(calls[0][0]).toBe("https://api.resend.com/contacts");
    expect(JSON.parse(String(calls[0][1].body))).toEqual({ email: "a@example.com", unsubscribed: false, segments: [{ id: "seg_test" }] });
    expect(calls[1][0]).toBe("https://api.resend.com/contacts/a%40example.com");
    expect(calls[1][1].method).toBe("PATCH");
    expect(JSON.parse(String(calls[1][1].body))).toEqual({ unsubscribed: true });
  });

  // Changed 2026-10-23 (review HIGH): broadcasts went to the provider segment, which ignored DB unsubscribes and
  // pauses. Digests now always go per recipient to DB-derived recipients, segment or not.
  it("getDigestSender is per-recipient even when a segment is configured", async () => {
    const { getDigestSender } = await import("../../src/lib/newsletter/sender");
    expect(getDigestSender({ secret: "s", baseUrl: "https://x" })?.kind).toBe("per-recipient");
    vi.stubEnv("RESEND_SEGMENT_ID", "");
    expect(getDigestSender({ secret: "s", baseUrl: "https://x" })?.kind).toBe("per-recipient");
  });
});
