import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("RESEND_API_KEY", "re_test_key_not_real");
  vi.stubEnv("CONTACT_EMAIL", "me@example.com");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("finding 3: the mail request is bounded", () => {
  it("sendMail resolves false within 5 s when Resend never answers", async () => {
    // A fetch that ignores its abort signal and never settles: the worst case.
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => {})));
    const { sendMail } = await import("../../src/lib/notify");
    let result: boolean | undefined;
    const p = sendMail({ subject: "s", text: "t" }).then((r) => (result = r));
    await vi.advanceTimersByTimeAsync(4_900);
    expect(result).toBeUndefined();
    await vi.advanceTimersByTimeAsync(200);
    await p;
    expect(result).toBe(false);
  });

  it("passes an abort signal to fetch", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { sendMail } = await import("../../src/lib/notify");
    await expect(sendMail({ subject: "s", text: "t" })).resolves.toBe(true);
    const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });
});
