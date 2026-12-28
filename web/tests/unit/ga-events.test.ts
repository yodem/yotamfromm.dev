import { describe, expect, it } from "vitest";
import {
  clearInternal,
  consentChangeRevokes,
  contextFrom,
  gaEvent,
  INTERNAL_KEY,
  internalParamOf,
  isInternal,
  markInternal,
  rssFeedOf,
  type DocLike,
  type GaEnv,
} from "../../src/lib/analytics/ga-events";
import { CONSENT_KEY, type StorageLike, type WindowLike } from "../../src/components/engagement/AnalyticsCore";

const ID = "G-AB12CD34EF";

function memoryStorage(init: Record<string, string> = {}): StorageLike {
  const data = { ...init };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => void (data[k] = v),
    removeItem: (k) => void delete data[k],
  };
}
const throwingStorage: StorageLike = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
  removeItem: () => {
    throw new Error("blocked");
  },
};

function fakeDoc(attrs?: Record<string, string>, opts: { skip?: boolean; lang?: string } = {}): DocLike {
  return {
    documentElement: { lang: opts.lang ?? "he" },
    querySelector: (sel: string) => {
      if (sel === "[data-ga-skip]") return opts.skip ? { getAttribute: () => "" } : null;
      if (sel === "[data-ga-mode]" && attrs) return { getAttribute: (n: string) => attrs[n] ?? null };
      return null;
    },
  };
}

type Call = unknown[];
function loadedWin(): { win: WindowLike; calls: Call[] } {
  const calls: Call[] = [];
  const win: WindowLike = { gtag: (...a: unknown[]) => void calls.push(a), [`ga-disable-${ID}`]: false };
  return { win, calls };
}
const env = (win: WindowLike, over: Partial<GaEnv> = {}): GaEnv => ({
  win,
  storage: memoryStorage(),
  doc: fakeDoc(),
  pathname: "/contact/",
  id: ID,
  ...over,
});

const ATTRS = { "data-ga-mode": "philosopher", "data-ga-type": "post", "data-ga-series": "friendship", "data-ga-lang": "he" };

describe("gaEvent consent gate (in memory)", () => {
  it("sends nothing when nothing is loaded", () => {
    const calls: Call[] = [];
    gaEvent("newsletter_request", {}, env({ gtag: (...a: unknown[]) => void calls.push(a) }));
    gaEvent("newsletter_request", {}, env({}));
    expect(calls).toHaveLength(0);
  });

  it("sends nothing when loaded then revoked: gtag stays, ga-disable is true", () => {
    const { win, calls } = loadedWin();
    win[`ga-disable-${ID}`] = true;
    expect(typeof win.gtag).toBe("function");
    expect(gaEvent("newsletter_request", {}, env(win))).toBe(false);
    expect(calls).toHaveLength(0);
  });

  it("still sends when storage throws but the page is loaded", () => {
    const { win, calls } = loadedWin();
    expect(gaEvent("newsletter_request", { method: "x" }, env(win, { storage: throwingStorage }))).toBe(true);
    expect(calls).toHaveLength(1);
  });

  it("sends nothing without a configured id", () => {
    const { win, calls } = loadedWin();
    gaEvent("newsletter_request", {}, env(win, { id: null }));
    expect(calls).toHaveLength(0);
  });

  it("sends nothing on a [data-ga-skip] page", () => {
    const { win, calls } = loadedWin();
    gaEvent("newsletter_request", {}, env(win, { doc: fakeDoc(ATTRS, { skip: true }) }));
    expect(calls).toHaveLength(0);
  });
});

describe("gaEvent payload", () => {
  it("sends the event with page context from data-ga attributes", () => {
    const { win, calls } = loadedWin();
    gaEvent("newsletter_request", { method: "newsletter" }, env(win, { doc: fakeDoc(ATTRS) }));
    expect(calls).toEqual([
      ["event", "newsletter_request", { method: "newsletter", content_mode: "philosopher", content_type: "post", series: "friendship", content_language: "he" }],
    ]);
  });

  it("falls back to the path for pages without data-ga attributes", () => {
    const a = loadedWin();
    gaEvent("x", {}, env(a.win, { pathname: "/developer/" }));
    expect(a.calls[0][2]).toEqual({ content_mode: "developer", content_type: "page", content_language: "he" });
    const b = loadedWin();
    gaEvent("x", {}, env(b.win, { pathname: "/contact/", doc: fakeDoc(undefined, { lang: "en-US" }) }));
    expect(b.calls[0][2]).toEqual({ content_mode: "site", content_type: "page", content_language: "en" });
  });

  it("context wins over caller params for the four context keys", () => {
    const { win, calls } = loadedWin();
    gaEvent(
      "share",
      { content_type: "page", content_mode: "x", series: "y", content_language: "en", item_id: "/a/" },
      env(win, { doc: fakeDoc(ATTRS) }),
    );
    expect(calls[0][2]).toEqual({ item_id: "/a/", content_mode: "philosopher", content_type: "post", series: "friendship", content_language: "he" });
  });

  it("adds traffic_type internal when the browser is flagged, and clearInternal removes it", () => {
    const { win, calls } = loadedWin();
    const storage = memoryStorage();
    markInternal(storage);
    expect(isInternal(storage)).toBe(true);
    gaEvent("x", {}, env(win, { storage }));
    expect((calls[0][2] as Record<string, string>).traffic_type).toBe("internal");
    clearInternal(storage);
    expect(isInternal(storage)).toBe(false);
    gaEvent("x", {}, env(win, { storage }));
    expect(calls[1][2]).not.toHaveProperty("traffic_type");
    expect(INTERNAL_KEY).toBe("ga-internal");
  });

  it("never throws when storage getItem throws, when gtag throws, or when the doc throws", () => {
    const { win } = loadedWin();
    expect(() => gaEvent("x", {}, env(win, { storage: throwingStorage }))).not.toThrow();
    const bad: WindowLike = { gtag: () => { throw new Error("boom"); }, [`ga-disable-${ID}`]: false };
    expect(() => gaEvent("x", {}, env(bad))).not.toThrow();
    const badDoc = { querySelector: () => { throw new Error("dom"); } } as unknown as DocLike;
    expect(() => gaEvent("x", {}, env(win, { doc: badDoc }))).not.toThrow();
    expect(isInternal(throwingStorage)).toBe(false);
    expect(() => markInternal(throwingStorage)).not.toThrow();
    expect(() => clearInternal(throwingStorage)).not.toThrow();
  });

  it("truncates parameter values to 100 characters", () => {
    const { win, calls } = loadedWin();
    gaEvent("x", { a: "é".repeat(150) }, env(win));
    expect((calls[0][2] as Record<string, string>).a).toHaveLength(100);
  });
});

describe("contextFrom", () => {
  it("falls back to site for an unknown data-ga-mode", () => {
    expect(contextFrom(fakeDoc({ "data-ga-mode": "zzz" }), "/").content_mode).toBe("site");
  });
});

describe("internalParamOf", () => {
  it("honours only ?ga_internal=0; =1 does nothing", () => {
    expect(internalParamOf("?ga_internal=0")).toBe("clear");
    expect(internalParamOf("?a=1&ga_internal=1")).toBeNull();
    expect(internalParamOf("?ga_internal=2")).toBeNull();
    expect(internalParamOf("")).toBeNull();
  });
});

describe("rssFeedOf", () => {
  const base = "https://yotamfromm.dev/philosopher/";
  it("matches relative and absolute same-site /rss/ links, pathname only", () => {
    expect(rssFeedOf("/rss/philosopher.xml", base)).toBe("/rss/philosopher.xml");
    expect(rssFeedOf("https://yotamfromm.dev/rss/all.xml?utm=1#x", base)).toBe("/rss/all.xml");
  });
  it("rejects other paths, other origins and garbage", () => {
    expect(rssFeedOf("/rssfoo/x", base)).toBeNull();
    expect(rssFeedOf("/philosopher/", base)).toBeNull();
    expect(rssFeedOf("https://evil.example/rss/x.xml", base)).toBeNull();
    expect(rssFeedOf("http://", base)).toBeNull();
  });
});

describe("consentChangeRevokes", () => {
  const stored = (choice: string) => JSON.stringify({ v: 1, choice, at: 1 });
  it("revokes on a denied, removed or unreadable consent value", () => {
    expect(consentChangeRevokes("analytics-consent", stored("denied"))).toBe(true);
    expect(consentChangeRevokes("analytics-consent", null)).toBe(true);
    expect(consentChangeRevokes("analytics-consent", "not json")).toBe(true);
  });
  it("does not revoke on a granted value or another key", () => {
    expect(consentChangeRevokes("analytics-consent", stored("granted"))).toBe(false);
    expect(consentChangeRevokes("other", stored("denied"))).toBe(false);
  });
  it("a storage clear in another tab (key null) revokes", () => {
    expect(consentChangeRevokes(null, null)).toBe(true);
  });
  it("CONSENT_KEY: granted JSON keeps, null revokes; an unrelated key never revokes", () => {
    expect(consentChangeRevokes(CONSENT_KEY, stored("granted"))).toBe(false);
    expect(consentChangeRevokes(CONSENT_KEY, null)).toBe(true);
    expect(consentChangeRevokes("unrelated", null)).toBe(false);
  });
});
