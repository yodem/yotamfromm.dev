// The search page says "your words are not sent anywhere". The words live after "#q=" in the address, so every path
// that could carry them out of the browser is checked here.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { guardTransport, loadGa, scrubWords, writeConsent, type DocumentLike, type WindowLike } from "../../src/components/engagement/AnalyticsCore";
import { beforeSend } from "../../src/components/engagement/VercelInsights";
import { clickEvent, type ElLike } from "../../src/lib/analytics/click-map";
import { gaEvent, type GaEnv } from "../../src/lib/analytics/ga-events";
import { INITIAL_READ_STATE, nextReadEvents } from "../../src/lib/analytics/read-depth";

const SRC = path.resolve(__dirname, "../../src");
const source = (file: string) => readFileSync(path.join(SRC, file), "utf8");
const allSource = (dir = SRC): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(p).isDirectory() ? allSource(p) : /\.tsx?$/.test(n) ? [p] : [];
  });

const ID = "G-AB12CD34EF";
const WORD = "זזקוואק";
const SITE = "https://yotamfromm.dev";
const PAGE = `${SITE}/search/#q=${encodeURIComponent(WORD)}`;
const carries = (s: string) => [WORD, encodeURIComponent(WORD), encodeURIComponent(encodeURIComponent(WORD))].some((w) => s.toLowerCase().includes(w.toLowerCase()));

afterEach(() => vi.unstubAllGlobals());

/** A window that records what really leaves through each transport. */
function network() {
  const out: string[] = [];
  class Xhr {
    url = "";
    open(_method: string, url: string | URL) {
      this.url = String(url);
    }
    send(body?: unknown) {
      out.push(`${this.url}\n${String(body ?? "")}`);
    }
  }
  const win = {
    navigator: {
      sendBeacon: (url: string | URL, body?: unknown) => (out.push(`${url}\n${String(body ?? "")}`), true),
    },
    fetch: (input: unknown, init?: { body?: unknown }) => {
      out.push(`${input instanceof Request ? input.url : String(input)}\n${String(init?.body ?? "")}`);
      return Promise.resolve();
    },
    XMLHttpRequest: Xhr,
  };
  return { win, out };
}

const COLLECT = "https://region1.google-analytics.com/g/collect";
// What gtag.js builds for its own page view after a history change: the address and the previous one.
const hit = new URLSearchParams({ v: "2", tid: ID, en: "page_view", dl: PAGE, dr: `${SITE}/developer/search/#q=${WORD}` }).toString();

describe("GA4: nothing the tag sends carries the words", () => {
  const through = {
    sendBeacon: (w: ReturnType<typeof network>["win"]) => w.navigator.sendBeacon(`${COLLECT}?${hit}`, hit),
    fetch: (w: ReturnType<typeof network>["win"]) => w.fetch(`${COLLECT}?${hit}`, { body: hit }),
    "fetch with a Request": (w: ReturnType<typeof network>["win"]) => w.fetch(new Request(`${COLLECT}?${hit}`)),
    XMLHttpRequest: (w: ReturnType<typeof network>["win"]) => {
      const x = new w.XMLHttpRequest();
      x.open("POST", `${COLLECT}?${hit}`);
      x.send(new URLSearchParams(hit));
    },
  };
  for (const [name, send] of Object.entries(through)) {
    it(`${name}, once GA is loaded (also on another page, before the search)`, () => {
      const { win, out } = network();
      const added: unknown[] = [];
      const doc: DocumentLike = {
        createElement: () => ({ async: false, src: "", id: "" }),
        getElementById: () => null,
        head: { appendChild: (n) => added.push(n) },
        cookie: "",
      };
      loadGa(ID, win as unknown as WindowLike, doc);
      expect(added).toHaveLength(1);
      send(win);
      expect(out).toHaveLength(1);
      expect(carries(out[0])).toBe(false);
      // the rest of the hit still arrives
      expect(out[0]).toContain("en=page_view");
      expect(out[0]).toContain(encodeURIComponent(`${SITE}/search/`));
    });
  }

  it("leaves the site's own requests as they are, and is installed once", () => {
    const { win, out } = network();
    guardTransport(win);
    const first = win.fetch;
    guardTransport(win);
    expect(win.fetch).toBe(first);
    void win.fetch("/api/contact/", { body: "see #q=abc" });
    expect(out[0]).toBe("/api/contact/\nsee #q=abc");
  });

  it("cuts a hand-written address too, and a JSON body", () => {
    expect(carries(scrubWords(`{"o":"${SITE}/search/#q=a&b=${WORD}"}`))).toBe(false);
    expect(scrubWords(`{"o":"${SITE}/search/#q=${WORD}"}`)).toBe(`{"o":"${SITE}/search/"}`);
  });

  it("every event of our own carries the address without its fragment, whole", () => {
    const calls: Record<string, string>[] = [];
    const env = (href: string): GaEnv => ({
      win: { [`ga-disable-${ID}`]: false, gtag: (...a: unknown[]) => void calls.push(a[2] as Record<string, string>) },
      storage: null,
      doc: { querySelector: () => null },
      pathname: new URL(href).pathname,
      href,
      id: ID,
    });
    const long = `${SITE}/developer/tags/${"a".repeat(120)}/`;
    gaEvent("scroll_depth", { percent: "25" }, env(PAGE));
    gaEvent("scroll_depth", { percent: "25" }, env(`${long}#q=${WORD}`));
    gaEvent("ui_click", { page_location: PAGE }, env(PAGE));
    expect(calls.map((c) => c.page_location)).toEqual([`${SITE}/search/`, long, `${SITE}/search/`]);
    expect(carries(JSON.stringify(calls))).toBe(false);
  });
});

describe("Vercel Analytics and Speed Insights", () => {
  it("beforeSend drops the fragment and keeps the rest of the event", () => {
    expect(beforeSend({ type: "pageview", url: PAGE })).toEqual({ type: "pageview", url: `${SITE}/search/` });
    expect(beforeSend({ type: "vital", url: `${SITE}/a/?x=1`, route: "/a" })).toEqual({ type: "vital", url: `${SITE}/a/?x=1`, route: "/a" });
  });

  it("the shell loads them only through the wrapper", () => {
    expect(source("components/RootShell.tsx")).not.toMatch(/@vercel\/(analytics|speed-insights)/);
    const direct = allSource().filter((f) => /from "@vercel\/(analytics|speed-insights)/.test(readFileSync(f, "utf8")));
    expect(direct.map((f) => path.relative(SRC, f))).toEqual(["components/engagement/VercelInsights.tsx"]);
    expect(source("components/engagement/VercelInsights.tsx").match(/beforeSend=\{beforeSend\}/g)).toHaveLength(2);
  });

  it("whatever else their scripts send to /_vercel/ is cut too", () => {
    const { win, out } = network();
    guardTransport(win);
    win.navigator.sendBeacon("/_vercel/insights/view", JSON.stringify({ o: PAGE, r: PAGE }));
    void win.fetch("/_vercel/speed-insights/vitals", { body: JSON.stringify({ href: PAGE }) });
    expect(out).toHaveLength(2);
    expect(carries(out.join())).toBe(false);
  });
});

describe("the other ways out", () => {
  /** An element inside the given ancestors, as far as click-map looks. */
  const el = (tag: string, attrs: Record<string, string>, inside: string[] = [], text = ""): ElLike => {
    const self: ElLike = {
      tagName: tag,
      textContent: text,
      getAttribute: (n) => attrs[n] ?? null,
      closest: (sel) => (sel.startsWith("a[href]") || sel.split(", ").some((s) => inside.includes(s)) ? self : null),
    };
    return self;
  };

  it("clicks: the search page and the menu's field are not measured; the header link sends a path only", async () => {
    expect(source("components/search/SearchPage.tsx")).toContain('className="search-page" data-ga-no-click=""');
    expect(clickEvent(el("BUTTON", {}, ["[data-ga-no-click]"], WORD), PAGE)).toBeNull();
    expect(clickEvent(el("BUTTON", {}, ["form"], WORD), PAGE)).toBeNull();
    expect(source("components/search/SearchField.tsx")).toContain("<form");
    // outside the page's container: the header link and any other link on a search page
    const link = clickEvent(el("A", { href: "/search/", "aria-label": "חיפוש" }), PAGE);
    const anchor = clickEvent(el("A", { href: "#main" }), PAGE);
    expect(link?.params.click_target).toBe("/search/");
    expect(carries(JSON.stringify([link, anchor]))).toBe(false);
  });

  it("read depth: its events hold a percent and nothing of the address", () => {
    const { events } = nextReadEvents(INITIAL_READ_STATE, { top: 0, height: 100, viewportBottom: 100, endInView: true, visible: true, elapsedMs: 0 });
    expect(events.length).toBe(3);
    for (const e of events) expect(Object.keys(e).sort()).toEqual(["name", "percent"]);
  });

  it("consent: only the choice and its time are stored", () => {
    const data: Record<string, string> = {};
    writeConsent({ getItem: () => null, setItem: (k, v) => void (data[k] = v), removeItem: () => {} }, "granted", 5);
    expect(data).toEqual({ "analytics-consent": '{"v":1,"choice":"granted","at":5}' });
  });

  it("views: the question about counting asks for the path, never the address", async () => {
    const asked: string[] = [];
    vi.stubGlobal("window", { location: new URL(PAGE) });
    vi.stubGlobal("fetch", (url: string) => (asked.push(url), Promise.resolve({ headers: { get: () => null } })));
    const { viewsOn } = await import("../../src/components/engagement/ViewCount");
    await viewsOn();
    expect(asked).toEqual(["/search/"]);
  });

  it("errors: nothing on the site reports an error from the browser", () => {
    const reporters = allSource().filter((f) => /sendBeacon\(|reportError\(|window\.onerror|["']unhandledrejection["']|@sentry\//.test(readFileSync(f, "utf8")));
    expect(reporters).toEqual([]);
  });

  it("share and result links: nothing on the search page copies or links the address", () => {
    const files = allSource(path.join(SRC, "components/search"));
    for (const f of files) expect(readFileSync(f, "utf8"), f).not.toMatch(/clipboard|navigator\.share|location\.href/);
    // a result links its piece's own address
    expect(source("components/search/SearchHit.tsx")).toContain("href={piece.url}");
  });

  it("the server: the words are written after the # only, and the field has no name to submit", () => {
    const page = source("components/search/SearchPage.tsx");
    expect(page).toContain("`#q=${encodeURIComponent(words)}`");
    expect(source("components/search/SearchEntry.tsx")).toContain("`${href}#q=${encodeURIComponent(words)}`");
    expect(page + source("components/search/SearchField.tsx")).not.toMatch(/\?q=|\bname="q"/);
  });
});
