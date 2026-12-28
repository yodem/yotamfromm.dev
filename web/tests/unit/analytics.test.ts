import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  actionFor,
  CONSENT_DEFAULT,
  CONSENT_KEY,
  CONSENT_MAX_AGE_MS,
  gaIdFrom,
  GA_SRC,
  loadGa,
  readConsent,
  revokeGa,
  mayAsk,
  visitOf,
  watchPastHero,
  writeConsent,
  type DocumentLike,
  type ScriptLike,
  type StorageLike,
  type Visit,
  type WindowLike,
} from "../../src/components/engagement/AnalyticsCore";
import { ConsentBanner } from "../../src/components/engagement/ConsentBanner";
import { ConsentSettings } from "../../src/components/engagement/ConsentSettings";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

function memoryStorage(init: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...init };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => void (data[k] = v),
    removeItem: (k) => void delete data[k],
  };
}

function fakeDoc(cookie = "", hostname = "www.example.org") {
  const appended: ScriptLike[] = [];
  const written: string[] = [];
  const doc: DocumentLike = {
    createElement: () => ({ async: false, src: "", id: "" }),
    getElementById: (id) => appended.find((s) => s.id === id) ?? null,
    head: { appendChild: (n) => appended.push(n) },
    get cookie() {
      return cookie;
    },
    set cookie(v: string) {
      written.push(v);
    },
    location: { hostname },
  };
  return { doc, appended, written };
}

const layerCalls = (win: WindowLike) => (win.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>));

describe("measurement id", () => {
  it("analytics is off unless the id is a GA4 id", () => {
    expect(gaIdFrom(undefined)).toBeNull();
    expect(gaIdFrom("")).toBeNull();
    expect(gaIdFrom("UA-12345-1")).toBeNull();
    expect(gaIdFrom("G-ABC<script>")).toBeNull();
    expect(gaIdFrom(" G-AB12CD34EF ")).toBe("G-AB12CD34EF");
  });
});

describe("<Analytics /> server render", () => {
  it("renders nothing and references nothing from Google without NEXT_PUBLIC_GA_ID", async () => {
    vi.stubEnv("NEXT_PUBLIC_GA_ID", "");
    const { Analytics } = await import("../../src/components/engagement/Analytics");
    expect(renderToStaticMarkup(createElement(Analytics))).toBe("");
  });

  it("with an id, the server HTML still has no script and no banner (both wait for the browser and for consent)", async () => {
    vi.stubEnv("NEXT_PUBLIC_GA_ID", "G-AB12CD34EF");
    const { Analytics } = await import("../../src/components/engagement/Analytics");
    const html = renderToStaticMarkup(createElement(Analytics));
    expect(html).not.toContain("googletagmanager");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("data-consent-banner");
  });
});

describe("stored consent", () => {
  it("no choice → ask; denied → nothing; granted → load", () => {
    expect(actionFor(null)).toBe("ask");
    expect(actionFor("denied")).toBe("nothing");
    expect(actionFor("granted")).toBe("load");
  });

  it("round-trips, expires after a year, and ignores junk or a throwing storage", () => {
    const s = memoryStorage();
    const now = Date.UTC(2026, 9, 23);
    expect(readConsent(s, now)).toBeNull();
    writeConsent(s, "denied", now);
    expect(JSON.parse(s.data[CONSENT_KEY])).toEqual({ v: 1, choice: "denied", at: now });
    expect(readConsent(s, now)).toBe("denied");
    writeConsent(s, "granted", now);
    expect(readConsent(s, now + 1000)).toBe("granted");
    expect(readConsent(s, now + CONSENT_MAX_AGE_MS + 1)).toBeNull();
    expect(readConsent(memoryStorage({ [CONSENT_KEY]: "{not json" }), now)).toBeNull();
    expect(readConsent(memoryStorage({ [CONSENT_KEY]: JSON.stringify({ choice: "yes", at: now }) }), now)).toBeNull();
    const throwing: StorageLike = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {},
    };
    expect(readConsent(throwing, now)).toBeNull();
    expect(() => writeConsent(throwing, "granted", now)).not.toThrow();
    expect(readConsent(null, now)).toBeNull();
  });
});

describe("loadGa (after consent only)", () => {
  it("sets Consent Mode v2 defaults to denied BEFORE granting analytics only, then adds gtag.js once", () => {
    const win: WindowLike = {};
    const { doc, appended } = fakeDoc();
    loadGa("G-AB12CD34EF", win, doc);
    const calls = layerCalls(win);
    expect(calls[0]).toEqual(["consent", "default", CONSENT_DEFAULT]);
    expect(Object.values(CONSENT_DEFAULT).every((v) => v === "denied")).toBe(true);
    expect(calls[1]).toEqual(["consent", "update", { analytics_storage: "granted" }]);
    expect(calls[2][0]).toBe("js");
    expect(calls[3]).toEqual(["config", "G-AB12CD34EF", { allow_google_signals: false, allow_ad_personalization_signals: false }]);
    expect(appended).toHaveLength(1);
    expect(appended[0].src).toBe(`${GA_SRC}?id=G-AB12CD34EF`);
    expect(appended[0].async).toBe(true);
    loadGa("G-AB12CD34EF", win, doc);
    expect(appended).toHaveLength(1);
  });

  it("loadGa with internal adds traffic_type to config, and sets it when the script is already loaded", () => {
    const win: WindowLike = {};
    const { doc } = fakeDoc();
    loadGa("G-AB12CD34EF", win, doc, { internal: true });
    expect(layerCalls(win)[3]).toEqual([
      "config",
      "G-AB12CD34EF",
      { allow_google_signals: false, allow_ad_personalization_signals: false, traffic_type: "internal" },
    ]);
    const win2: WindowLike = {};
    const d2 = fakeDoc();
    loadGa("G-AB12CD34EF", win2, d2.doc);
    loadGa("G-AB12CD34EF", win2, d2.doc, { internal: true });
    expect(layerCalls(win2).at(-1)).toEqual(["set", { traffic_type: "internal" }]);
  });

  it("refuses a malformed id", () => {
    const win: WindowLike = {};
    const { doc, appended } = fakeDoc();
    loadGa("UA-1", win, doc);
    expect(appended).toHaveLength(0);
    expect(win.dataLayer).toBeUndefined();
  });
});

describe("revokeGa (withdrawal)", () => {
  it("denies again, disables the tag and deletes the _ga cookies on the host and its parent domains", () => {
    const win: WindowLike = {};
    const { doc } = fakeDoc();
    loadGa("G-AB12CD34EF", win, doc);
    const { doc: doc2, written } = fakeDoc("_ga=GA1.1.1; theme=dark; _ga_AB12CD34EF=GS1.1", "www.example.org");
    revokeGa("G-AB12CD34EF", win, doc2);
    expect(win["ga-disable-G-AB12CD34EF"]).toBe(true);
    expect(layerCalls(win).at(-1)).toEqual(["consent", "update", CONSENT_DEFAULT]);
    expect(written.some((c) => c.startsWith("_ga=;") && c.includes("Domain=example.org"))).toBe(true);
    expect(written.some((c) => c.startsWith("_ga_AB12CD34EF=;") && !c.includes("Domain"))).toBe(true);
    expect(written.some((c) => c.startsWith("theme="))).toBe(false);
  });
});

describe("banner and settings markup", () => {
  it("two equal buttons, a named landmark, a link to the privacy page", () => {
    const html = renderToStaticMarkup(createElement(ConsentBanner, { onAccept: () => {}, onDecline: () => {} }));
    expect(html).toMatch(/<section[^>]*aria-label="הסכמה לסטטיסטיקת ביקורים"/);
    const buttons = [...html.matchAll(/<button([^>]*)>([^<]*)<\/button>/g)];
    expect(buttons.map((b) => b[2])).toEqual(["בסדר גמור", "לא, תודה"]);
    expect(new Set(buttons.map((b) => b[1])).size).toBe(1); // identical attributes: neither is primary
    expect(html).toContain('href="/privacy/"');
    expect(html).toContain('data-ga-no-click=""'); // the choice itself is never counted as a click
  });

  it("the settings control renders only when analytics is on", () => {
    expect(renderToStaticMarkup(createElement(ConsentSettings, { enabled: false }))).toBe("");
    expect(renderToStaticMarkup(createElement(ConsentSettings, { enabled: true }))).toContain("<button");
  });
});

describe("the consent question waits for the home hero", () => {
  const hero = {} as Element;
  const setup = (el: Element | null, scrollHeight = 4000) => {
    const calls: boolean[] = [];
    let fire: (e: { isIntersecting: boolean }[]) => void = () => {};
    const observed: Element[] = [];
    let stopped = 0;
    class Fake {
      constructor(cb: typeof fire) {
        fire = cb;
      }
      observe(e: Element) {
        observed.push(e);
      }
      disconnect() {
        stopped++;
      }
    }
    const stop = watchPastHero({ querySelector: () => el, documentElement: { scrollHeight, clientHeight: 900 } }, Fake, (v) => calls.push(v));
    return { calls, observed, fire: (v: boolean) => fire([{ isIntersecting: v }]), stop, stopped: () => stopped };
  };

  it("over the hero it is held; past it, it shows; back up, it is held again", () => {
    const s = setup(hero);
    expect(s.observed).toEqual([hero]);
    expect(s.calls, "nothing is shown before the observer reports").toEqual([]);
    s.fire(true);
    s.fire(false);
    s.fire(true);
    expect(s.calls).toEqual([false, true, false]);
    s.stop();
    expect(s.stopped()).toBe(1);
  });

  it("a page without a hero, or one that cannot scroll, asks at once", () => {
    expect(setup(null).calls).toEqual([true]);
    expect(setup(hero, 900).calls).toEqual([true]);
  });

  it("a browser without IntersectionObserver asks at once instead of throwing", () => {
    const calls: boolean[] = [];
    const stop = watchPastHero({ querySelector: () => hero, documentElement: { scrollHeight: 4000, clientHeight: 900 } }, undefined, (v) => calls.push(v));
    expect(calls).toEqual([true]);
    expect(stop).not.toThrow();
  });
});

// The client's own state machine, step by step: the visit is derived in the same render as the path, and the observer of
// a visit reports under that visit's id (AnalyticsClient.tsx).
describe("the consent question across route changes", () => {
  const walk = (start: string) => {
    let visit: Visit = { path: start, id: 0 };
    let passed: number | null = null;
    return {
      /** the first render on the new route, before any effect ran */
      go: (path: string) => mayAsk((visit = visitOf(visit, path)), passed),
      /** what this visit's observer reports, then the next render */
      report: (past: boolean) => {
        passed = past ? visit.id : null;
        return mayAsk(visit, passed);
      },
      shown: () => mayAsk(visit, passed),
    };
  };

  it("a page without a hero asks from its first render", () => {
    expect(walk("/about/").shown()).toBe(true);
  });

  it("from an open question on /about/ to the home: nothing on the first render, then it shows past the hero", () => {
    const w = walk("/about/");
    expect(w.shown()).toBe(true);
    expect(w.go("/")).toBe(false);
    expect(w.report(false)).toBe(false);
    expect(w.report(true)).toBe(true);
    expect(w.report(false), "back up over the hero").toBe(false);
  });

  it("home, past the hero, /about/, and back: every stay on the home starts hidden", () => {
    const w = walk("/");
    expect(w.shown()).toBe(false);
    expect(w.report(true)).toBe(true);
    expect(w.go("/about/")).toBe(true);
    expect(w.go("/")).toBe(false);
    expect(w.report(true)).toBe(true);
    expect(w.go("/privacy/")).toBe(true);
    expect(w.go("/")).toBe(false);
  });

  it("the same path is the same visit, so a re-render keeps what was seen", () => {
    const v: Visit = { path: "/", id: 3 };
    expect(visitOf(v, "/")).toBe(v);
    expect(mayAsk(visitOf(v, "/"), 3)).toBe(true);
  });

  it("no observer, or no hero on the home: that visit is reported passed at once, and only that visit", () => {
    for (const [el, Observer] of [[{} as Element, undefined], [null, class { observe() {} disconnect() {} }]] as const) {
      const w = walk("/about/");
      expect(w.go("/")).toBe(false);
      let shown = false;
      watchPastHero({ querySelector: () => el, documentElement: { scrollHeight: 4000, clientHeight: 900 } }, Observer, (past) => (shown = w.report(past)));
      expect(shown).toBe(true);
      w.go("/about/");
      expect(w.go("/")).toBe(false);
    }
  });
});
