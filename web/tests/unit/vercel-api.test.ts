import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadVercelAnalytics } from "../../src/lib/analytics/vercel-api";

const NOW = new Date("2026-11-27T12:00:00Z");
const TOKEN = "tok_secret_123";

const days = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(NOW.getTime() - (29 - i) * 86_400_000).toISOString().slice(0, 10);
  return { timestamp: `${d}T00:00:00.000Z`, visitors: 2, pageviews: 5 };
});
const paths = [
  ...Array.from({ length: 10 }, (_, i) => ({ requestPath: `/p${i}/`, visitors: 10 - i, pageviews: 20 - i })),
  { requestPath: "Others", visitors: 99, pageviews: 99 },
];

function stub(status = 200) {
  return vi.fn(async (url: URL | string) => {
    const by = new URL(String(url)).searchParams.get("by");
    return new Response(JSON.stringify({ version: 1, data: by === "day" ? days : paths }), { status });
  });
}

describe("loadVercelAnalytics", () => {
  beforeEach(() => {
    vi.stubEnv("VERCEL_ANALYTICS_TOKEN", TOKEN);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("sums the day rows for 7 and 30 days", async () => {
    const r = await loadVercelAnalytics(NOW, stub() as unknown as typeof fetch);
    expect(r.status).toBe("ok");
    if (r.status !== "ok") return;
    expect(r.week).toEqual({ visitors: 14, pageviews: 35 });
    expect(r.month).toEqual({ visitors: 60, pageviews: 150 });
  });

  it("returns the top 10 paths without Others", async () => {
    const r = await loadVercelAnalytics(NOW, stub() as unknown as typeof fetch);
    if (r.status !== "ok") throw new Error("expected ok");
    expect(r.topPaths).toHaveLength(10);
    expect(r.topPaths.map((p) => p.path)).not.toContain("Others");
    expect(r.topPaths[0]).toEqual({ path: "/p0/", visitors: 10, pageviews: 20 });
  });

  it("is off without the token and makes no request", async () => {
    vi.stubEnv("VERCEL_ANALYTICS_TOKEN", "");
    const f = stub();
    expect(await loadVercelAnalytics(NOW, f as unknown as typeof fetch)).toEqual({ status: "off" });
    expect(f).not.toHaveBeenCalled();
  });

  it("is error on HTTP 403", async () => {
    expect(await loadVercelAnalytics(NOW, stub(403) as unknown as typeof fetch)).toEqual({ status: "error" });
  });

  it("is error when fetch throws", async () => {
    const f = vi.fn(async () => {
      throw new Error("boom");
    });
    expect(await loadVercelAnalytics(NOW, f as unknown as typeof fetch)).toEqual({ status: "error" });
  });

  it("sends the bearer token and the project query", async () => {
    const f = stub();
    await loadVercelAnalytics(NOW, f as unknown as typeof fetch);
    expect(f).toHaveBeenCalledTimes(2);
    for (const call of f.mock.calls as unknown as [URL, RequestInit][]) {
      expect((call[1].headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
      expect(call[0].searchParams.get("projectId")).toBe("prj_oas3qwtrbOCjUJsYm0TZjgOXnXJI");
      expect(call[0].searchParams.get("until")).toBe("2026-11-27");
      expect(call[0].searchParams.get("since")).toBe("2026-10-29");
    }
    const bys = (f.mock.calls as unknown as [URL][]).map((c) => c[0].searchParams.get("by")).sort();
    expect(bys).toEqual(["day", "requestPath"]);
  });

  it("never puts the token in the result or the log", async () => {
    const ok = await loadVercelAnalytics(NOW, stub() as unknown as typeof fetch);
    const bad = await loadVercelAnalytics(NOW, stub(403) as unknown as typeof fetch);
    expect(JSON.stringify(ok)).not.toContain(TOKEN);
    expect(JSON.stringify(bad)).not.toContain(TOKEN);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(TOKEN);
  });

  it("is error when the body has no data array", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ version: 1 }), { status: 200 }));
    expect(await loadVercelAnalytics(NOW, f as unknown as typeof fetch)).toEqual({ status: "error" });
    expect(String(vi.mocked(console.error).mock.calls[0][0])).toContain("shape");
  });

  it.each([
    ["negative visitors", { visitors: -1 }],
    ["non-numeric pageviews", { pageviews: "5" }],
    ["non-finite visitors", { visitors: null }],
    ["missing timestamp", { timestamp: undefined }],
  ])("is error on a malformed day row: %s", async (_n, patch) => {
    const bad = [...days, { ...days[0], ...patch }];
    const f = vi.fn(async (url: URL | string) => {
      const by = new URL(String(url)).searchParams.get("by");
      return new Response(JSON.stringify({ data: by === "day" ? bad : paths }), { status: 200 });
    });
    expect(await loadVercelAnalytics(NOW, f as unknown as typeof fetch)).toEqual({ status: "error" });
  });

  it("is error on a path row without a string requestPath", async () => {
    const bad = [...paths, { requestPath: 7, visitors: 1, pageviews: 1 }];
    const f = vi.fn(async (url: URL | string) => {
      const by = new URL(String(url)).searchParams.get("by");
      return new Response(JSON.stringify({ data: by === "day" ? days : bad }), { status: 200 });
    });
    expect(await loadVercelAnalytics(NOW, f as unknown as typeof fetch)).toEqual({ status: "error" });
  });

  it("logs only a category when header validation throws on a malformed token", async () => {
    const bad = "tok_bad\nsecret_456";
    vi.stubEnv("VERCEL_ANALYTICS_TOKEN", bad);
    const f = vi.fn(async (_u: URL | string, init?: RequestInit) => {
      new Headers(init?.headers); // native validation throws on the newline
      return new Response("{}");
    });
    let msg = "";
    try {
      new Headers({ Authorization: `Bearer ${bad}` });
    } catch (e) {
      msg = (e as Error).message;
    }
    expect(msg).not.toBe("");
    expect(await loadVercelAnalytics(NOW, f as unknown as typeof fetch)).toEqual({ status: "error" });
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(logged).not.toContain("secret_456");
    expect(logged).not.toContain("tok_bad");
    expect(logged).not.toContain(msg);
    expect(logged).toContain("network");
  });
});
