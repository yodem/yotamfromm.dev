// The search page says "your words are not sent anywhere". The words never stay in the address (history.state holds
// them) and GA4 is off on a search page; every other path that could carry them out is checked here too.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { holdGa, loadGa, loadGaOn, revokeGa, writeConsent, type DocumentLike, type WindowLike } from "../../src/components/engagement/AnalyticsCore";
import { beforeSend } from "../../src/components/engagement/VercelInsights";
import { clickEvent, type ElLike } from "../../src/lib/analytics/click-map";
import { gaEvent, type GaEnv } from "../../src/lib/analytics/ga-events";
import { INITIAL_READ_STATE, nextReadEvents } from "../../src/lib/analytics/read-depth";
import { keepWords, keptWords, takeWords, tellRouter } from "../../src/lib/search/address";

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

/** A window with an address and a history: `heard` is what a tag that wraps history.replaceState is told. */
function browser(href: string, state: Record<string, unknown> | null) {
  const heard: unknown[][] = [];
  const native = function (this: { state: unknown }, data: unknown, _unused: string, url: string) {
    this.state = data;
    location.href = new URL(url, location.href).href;
  };
  const location = {
    href,
    get hash() {
      return new URL(this.href).hash;
    },
    get pathname() {
      return new URL(this.href).pathname;
    },
    get search() {
      return new URL(this.href).search;
    },
  };
  const history = {
    state,
    replaceState(data: unknown, unused: string, url: string) {
      heard.push([data, url]);
      native.call(this, data, unused, url);
    },
  };
  vi.stubGlobal("window", { location, history });
  vi.stubGlobal("History", { prototype: { replaceState: native } });
  return { location, history, heard };
}

describe("the words never stay in the address", () => {
  const next = { __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: { tree: 1 } };

  it("an address that arrives with #q= loses it, and the words sit beside what Next keeps", () => {
    const b = browser(`${PAGE}`, { ...next });
    expect(takeWords()).toBe(WORD);
    expect(b.location.href).toBe(`${SITE}/search/`);
    expect(b.history.state).toEqual({ ...next, siteSearch: WORD });
    expect(b.heard).toEqual([]); // no wrapped replaceState saw it, so no tag did
    expect(keptWords()).toBe(WORD);
    expect(takeWords()).toBeNull();
  });

  it("typing writes the state only", () => {
    const b = browser(`${SITE}/search/?x=1`, { ...next });
    keepWords(WORD);
    expect(b.location.href).toBe(`${SITE}/search/?x=1`);
    expect(b.history.state).toEqual({ ...next, siteSearch: WORD });
    expect(b.heard).toEqual([]);
  });

  it("another anchor or a broken address is not a search", () => {
    const b = browser(`${SITE}/search/#main`, null);
    expect(takeWords()).toBeNull();
    expect(b.location.hash).toBe("#main");
    b.location.href = `${SITE}/search/#q=%E0%A4%A`;
    expect(takeWords()).toBe("");
    expect(b.location.href).toBe(`${SITE}/search/`);
  });

  it("the router is handed the clean address without its own keys, which it adds back", () => {
    const b = browser(`${SITE}/search/`, { ...next, siteSearch: WORD });
    tellRouter();
    expect(b.heard).toEqual([[{ siteSearch: WORD }, "/search/"]]);
  });

  it("the search page takes them before any effect of the analytics, and keeps them out of the address", () => {
    const page = source("components/search/SearchPage.tsx");
    expect(page).toMatch(/useLayoutEffect\(\(\) => \{\s*setFirst[\s\S]{0,200}takeWords\(\)/);
    expect(page).not.toMatch(/`#q=|replaceState|location\.hash/);
    // the two ways in that still arrive with an address
    expect(source("components/search/SearchEntry.tsx")).toContain("`${href}#q=${encodeURIComponent(words)}`");
  });
});

it("the plan page says where the words live", () => {
  const plan = readFileSync(path.resolve(SRC, "../../docs/plans/2027-01-01-site-search/page.json"), "utf8");
  expect(plan).not.toMatch(/stays in the part of the address|address form #q=/);
  expect(plan.match(/history\.state/g)).toHaveLength(2);
  expect(JSON.parse(plan)).not.toHaveProperty("permissions");
});

describe("GA4 is off on a search page", () => {
  function tag() {
    const added: string[] = [];
    const win: WindowLike = {};
    const doc: DocumentLike = {
      createElement: () => ({ async: false, src: "", id: "" }),
      getElementById: (id) => (added.includes(id) ? {} : null),
      head: { appendChild: (n) => added.push(n.id) },
      cookie: "",
    };
    const off = () => win[`ga-disable-${ID}`];
    return { win, doc, added, off };
  }

  it("is not even loaded on one, and loads on the next page", () => {
    const t = tag();
    for (const path of ["/search/", "/developer/search/"]) loadGaOn(path, ID, t.win, t.doc);
    expect(t.added).toEqual([]);
    loadGaOn("/developer/", ID, t.win, t.doc);
    expect(t.added).toHaveLength(1);
    expect(t.off()).toBe(false);
  });

  it("loaded elsewhere, it is switched off while the page is held and back on after", () => {
    const t = tag();
    loadGa(ID, t.win, t.doc);
    const release = holdGa(ID, t.win);
    expect(t.off()).toBe(true);
    release();
    expect(t.off()).toBe(false);
  });

  it("consent given on a search page: still off there, on after leaving", () => {
    const t = tag();
    const release = holdGa(ID, t.win);
    loadGa(ID, t.win, t.doc);
    expect(t.off()).toBe(true);
    release();
    expect(t.off()).toBe(false);
  });

  it("consent withdrawn on a search page: off there and off after", () => {
    const t = tag();
    loadGa(ID, t.win, t.doc);
    const release = holdGa(ID, t.win);
    revokeGa(ID, t.win, t.doc);
    release();
    expect(t.off()).toBe(true);
  });

  it("without consent, leaving a search page does not switch it on", () => {
    const t = tag();
    holdGa(ID, t.win)();
    expect(t.off()).toBe(true);
  });

  it("the search page holds it before it can load, and Back to a search page holds it at once", () => {
    expect(source("components/search/SearchPage.tsx")).toMatch(/useLayoutEffect\(\(\) => \{\s*const gaId = configuredGaId\(\);\s*return gaId \? holdGa\(/);
    const client = source("components/engagement/AnalyticsClient.tsx");
    expect(client).not.toMatch(/\bloadGa\(/);
    expect(client).toContain('window.addEventListener("popstate", onPop, true)');
    // the header link is the one client navigation into a search page: off before the router pushes the address
    expect(source("components/search/SearchEntry.tsx")).toContain("holdGa(gaId, window as never)");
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

  it("the server: the field has no name to submit, and no query string carries the words", () => {
    expect(source("components/search/SearchPage.tsx") + source("components/search/SearchField.tsx")).not.toMatch(/\?q=|\bname="q"/);
  });
});
