import { beforeAll, describe, expect, it, vi } from "vitest";
import { createSearchClient, type Answer } from "../../src/lib/search/client";
import { Engine, MAX_WORDS, pieceId, splitHits, type Facts } from "../../src/lib/search/engine";
import { searchMeta, searchText } from "../../src/lib/search/index-data";
import { normalize } from "../../src/lib/search/normalize";
import { createSession, type Request as Request_ } from "../../src/lib/search/worker";
import cases from "./search-queries.json";

const piece = (slug: string, over: Partial<Facts> = {}): Facts => ({
  mode: "together", slug, url: `/together/posts/${slug}/`, title: "כותרת", summary: "", tags: [], type: "post", lang: "he", created: "2026-01-01", ...over,
});
const built = (pieces: Facts[], text: Record<string, string> = {}) => {
  const e = new Engine(pieces);
  e.addText(Object.fromEntries(pieces.map((p) => [pieceId(p), text[p.slug] ?? ""])));
  return e;
};
const slugs = (e: Engine, q: string) => e.search(q).hits.map((h) => h.piece.slug);
const marked = (text: string, ranges: [number, number][]) => splitHits(text, ranges).filter((p) => p.hit).map((p) => p.text);

describe("the real content", () => {
  let engine: Engine;
  beforeAll(async () => {
    engine = new Engine((await searchMeta()).pieces);
    engine.addText(searchText().text);
  });

  it("has 30 to 50 queries", () => {
    expect(cases.length).toBeGreaterThanOrEqual(30);
    expect(cases.length).toBeLessThanOrEqual(50);
  });

  it.each(cases)("$q ($why)", ({ q, expect: slug }) => {
    const found = engine.search(q);
    if (slug === null) expect(found.hits.map((h) => h.piece.slug)).toEqual([]);
    else expect(found.hits.slice(0, 3).map((h) => h.piece.slug)).toContain(slug);
  });

  it("marks whole words of the original text, and passages hold no markup", () => {
    for (const { q } of cases)
      for (const h of engine.search(q).hits) {
        expect(h.passage.text).not.toMatch(/\]\(|<!--|-->|```|https?:\/\//);
        for (const [a, b] of h.passage.ranges) {
          expect(a >= 0 && a < b && b <= h.passage.text.length).toBe(true);
          expect(normalize(h.passage.text.slice(a, b))).not.toContain(" ");
        }
        for (const [a, b] of h.titleRanges) expect(normalize(h.piece.title.slice(a, b))).not.toBe("");
      }
  });

  it("suggests a word one letter away only when nothing is found", () => {
    expect(engine.search("שלוום").suggestion).toBe("שלום");
    expect(engine.search("agnet").suggestion).toBe("agent");
    expect(engine.search("תשובה").suggestion).toBeUndefined();
    expect(engine.search("תשובה qwzxv")).toMatchObject({ relaxed: true });
    expect(engine.search("תשובה qwzxv").suggestion).toBeUndefined();
  });

  it("times a full index and a query", async () => {
    const [meta, text] = [JSON.stringify(await searchMeta()), JSON.stringify(searchText())];
    let t = performance.now();
    const e = new Engine(JSON.parse(meta).pieces);
    e.addText(JSON.parse(text).text);
    const index = performance.now() - t;
    const times = cases.map(({ q }) => ((t = performance.now()), e.search(q), performance.now() - t)).sort((a, b) => a - b);
    console.log(`parse and index ${index.toFixed(0)} ms; query median ${times[times.length >> 1].toFixed(1)} ms, worst ${times.at(-1)!.toFixed(1)} ms`);
  });
});

describe("ranking and passages", () => {
  const e = built(
    [
      piece("body"),
      piece("summary", { summary: "על אהבה" }),
      piece("tag", { tags: ["אהבה"] }),
      piece("title", { title: "אהבה" }),
    ],
    { body: "יש כאן אהבה" },
  );

  it("ranks title, then tags, then summary, then body", () => {
    expect(slugs(e, "אהבה")).toEqual(["title", "tag", "summary", "body"]);
  });

  it("says which tag or series matched when nothing else shows why", () => {
    const s = built([piece("p", { tags: ["אהבה", "שלום"], series: { he: "פרשת שבוע", en: "Weekly portion" } })], { p: "טקסט" });
    const why = (q: string) => s.search(q).hits[0].labels?.map((l) => [l.text, marked(l.text, l.ranges)]);
    expect(why("אהבה")).toEqual([["אהבה", ["אהבה"]]]);
    expect(why("portion")).toEqual([["Weekly portion", ["portion"]]]);
    expect(why("טקסט")).toBeUndefined();
    // one word from the text, the other from the tag only: the tag is still said
    expect(why("טקסט שלום")).toEqual([["שלום", ["שלום"]]]);
    const t = built([piece("t", { title: "אהבה", tags: ["אהבה"] })]);
    expect(t.search("אהבה").hits[0].labels).toBeUndefined();
  });

  it("finds a series by either name", () => {
    const s = built([piece("s", { series: { he: "פרשת שבוע", en: "Weekly portion" } })]);
    expect(slugs(s, "portion")).toEqual(["s"]);
    expect(slugs(s, "פרשת")).toEqual(["s"]);
  });

  it("damps a long body", () => {
    const s = built([piece("long"), piece("short")], { long: `אור ${"מילה ".repeat(2000)}`, short: "אור קטן" });
    expect(slugs(s, "אור")).toEqual(["short", "long"]);
  });

  it("asks for every word, else says it is relaxed", () => {
    const s = built([piece("both"), piece("one")], { both: "אור וחושך", one: "אור בלבד" });
    expect(s.search("אור חושך")).toMatchObject({ relaxed: false, hits: [{ piece: { slug: "both" } }] });
    expect(s.search("אור qwzxv")).toMatchObject({ relaxed: true });
    expect(s.search("אור qwzxv").hits).toHaveLength(2);
  });

  it("cuts around the densest match at word borders, ranges on the pointed original", () => {
    const filler = "דברים רבים מאוד כאן ".repeat(30);
    const s = built([piece("p")], { p: `תְּשׁוּבָה לבד. ${filler}הַתְּשׁוּבָה שֶׁל הָרַמְבַּ״ם היא תשובה. ${filler}` });
    const [hit] = s.search('תשובה רמב"ם').hits;
    expect(hit.places).toBe(4);
    expect(marked(hit.passage.text, hit.passage.ranges)).toEqual(["הַתְּשׁוּבָה", "הָרַמְבַּ״ם", "תשובה"]);
    expect(hit.passage).toMatchObject({ from: "text", cutStart: true, cutEnd: true });
    expect(hit.passage.text.length).toBeLessThan(260);
    const src = `תְּשׁוּבָה לבד. ${filler}הַתְּשׁוּבָה שֶׁל הָרַמְבַּ״ם היא תשובה. ${filler}`;
    const at = src.indexOf(hit.passage.text);
    expect(at).toBeGreaterThan(0);
    expect([src[at - 1], src[at + hit.passage.text.length]]).toEqual([" ", " "]);
  });

  it("searches titles before the text, and no slice shows half a site", () => {
    const pieces = [piece("a", { title: "אור" }), piece("b")];
    const s = new Engine(pieces);
    s.indexText({ "together/a": "", "together/b": "אור" }, 0, 2);
    expect(s.hasText).toBe(false);
    expect(slugs(s, "אור")).toEqual(["a"]);
    s.commitText();
    expect(slugs(s, "אור")).toEqual(["a", "b"]);
  });

  it("a body that is missing or no string is an error, not an empty text", () => {
    const pieces = [piece("a"), piece("b")];
    for (const bad of [{ "together/a": "x" }, { "together/a": "x", "together/b": 7 as unknown as string }] as Record<string, string>[])
      expect(() => new Engine(pieces).addText(bad)).toThrow("together/b");
    const half = new Engine(pieces);
    half.indexText({ "together/a": "x" }, 0, 1);
    expect(() => half.commitText()).toThrow("together/b");
    expect(half.hasText).toBe(false);
  });

  it("caps the query and takes any characters literally", () => {
    const s = built([piece("p")], { p: "אבג tail" });
    expect(s.search(`${"x ".repeat(100)}אבג`).hits).toEqual([]); // past 200 characters
    const many = Array.from({ length: MAX_WORDS }, (_, i) => `zz${i}`).join(" ");
    expect(s.search(`${many} tail`).hits).toEqual([]); // the ninth word is not read
    expect(() => s.search("((((.*+?[")).not.toThrow();
    expect(s.search("constructor __proto__").hits).toEqual([]);
  });
});

describe("the client (on the page, as when workers are missing)", () => {
  const meta = JSON.stringify({ v: 1, pieces: [piece("a", { title: "אור" }), piece("b")] });
  const text = JSON.stringify({ v: 1, text: { "together/a": "", "together/b": "אור" } });
  const serve = (broken: Set<string>) =>
    (async (url: unknown) => {
      const name = String(url).split("/").pop()!;
      if (broken.has(name)) return new Response("no", { status: 500 });
      return new Response(name === "meta.json" ? meta : text);
    }) as typeof fetch;
  const count = (a: Answer) => (a.state === "found" ? a.found.hits.length : a.state);

  it("finds titles before the text has arrived, then the text", async () => {
    const c = createSearchClient({ createWorker: null, fetch: serve(new Set()) });
    const early = await c.search("אור");
    expect(early).toMatchObject({ state: "found", titlesOnly: true });
    expect(count(early)).toBe(1);
    expect(await c.loadText()).toEqual({ ok: true });
    const late = await c.search("אור");
    expect(late).toMatchObject({ state: "found", titlesOnly: false });
    expect(count(late)).toBe(2);
  });

  it("drops the answer to an older query", async () => {
    const c = createSearchClient({ createWorker: null, fetch: serve(new Set()) });
    const [old, latest] = await Promise.all([c.search("או"), c.search("אור")]);
    expect(old).toEqual({ state: "stale" });
    expect(latest).toMatchObject({ state: "found", query: "אור" });
  });

  it("says a failed file is a failure, and a retry loads it", async () => {
    const broken = new Set(["meta.json"]);
    const c = createSearchClient({ createWorker: null, fetch: serve(broken) });
    expect(await c.search("אור")).toEqual({ state: "failed", reason: "network" });
    broken.clear();
    broken.add("text.json");
    expect((await c.loadMeta()).ok).toBe(true);
    expect(await c.loadText()).toEqual({ ok: false, reason: "network" });
    expect(await c.search("אור")).toMatchObject({ state: "found", titlesOnly: true });
    broken.clear();
    expect(await c.loadText()).toEqual({ ok: true });
  });

  it("fails a file that takes too long", async () => {
    const never = (() => new Promise<Response>(() => {})) as typeof fetch;
    const c = createSearchClient({ createWorker: null, fetch: never, timeoutMs: 20 });
    expect(await c.loadMeta()).toEqual({ ok: false, reason: "timeout" });
    expect(await c.search("אור")).toEqual({ state: "failed", reason: "timeout" });
  });

  it("calls an unreadable file bad, not empty", async () => {
    const junk = (async () => new Response('{"v":1,"pieces":[]}')) as typeof fetch;
    expect(await createSearchClient({ createWorker: null, fetch: junk }).search("אור")).toEqual({ state: "failed", reason: "bad-file" });
  });

  it("reads the files again when a working worker breaks", async () => {
    const serveIt = serve(new Set());
    const session = createSession({ fetch: serveIt });
    let broken = false;
    const worker = new EventTarget() as unknown as Worker;
    worker.terminate = () => {};
    worker.postMessage = (req: Request_) =>
      void (broken
        ? Promise.resolve().then(() => worker.dispatchEvent(new Event("error")))
        : session(req).then((data) => worker.dispatchEvent(new MessageEvent("message", { data }))));
    const c = createSearchClient({ createWorker: () => worker, fetch: serveIt });
    expect(await c.loadText()).toEqual({ ok: true });
    broken = true;
    expect(await c.search("אור")).toMatchObject({ state: "found", titlesOnly: false });
  });

  it("goes on in the page when the worker does not start", async () => {
    const dead = () => {
      const w = new EventTarget() as unknown as Worker;
      w.postMessage = () => void setTimeout(() => w.dispatchEvent(new Event("error")), 0);
      w.terminate = () => {};
      return w;
    };
    const c = createSearchClient({ createWorker: dead, fetch: serve(new Set()) });
    expect(count(await c.search("אור"))).toBe(1);
    expect(await c.loadText()).toEqual({ ok: true });
    expect(count(await c.search("אור"))).toBe(2);
  });

  it("a text file that lacks a piece is asked for once past the cache, then is a failed file", async () => {
    const asked: (RequestCache | undefined)[] = [];
    const old = JSON.stringify({ v: 1, text: { "together/a": "" } });
    const serving = (fresh: string) =>
      (async (url: unknown, init?: RequestInit) => {
        if (String(url).endsWith("meta.json")) return new Response(meta);
        asked.push(init?.cache);
        return new Response(init?.cache === "reload" ? fresh : old);
      }) as typeof fetch;

    const healed = createSearchClient({ createWorker: null, fetch: serving(text) });
    expect(await healed.loadText()).toEqual({ ok: true });
    expect(asked).toEqual([undefined, "reload"]);
    expect(count(await healed.search("אור"))).toBe(2);

    const stuck = createSearchClient({ createWorker: null, fetch: serving(old) });
    expect(await stuck.loadText()).toEqual({ ok: false, reason: "bad-file" });
    expect(await stuck.search("אור")).toMatchObject({ state: "found", titlesOnly: true });
  });

  it("ends a worker that never answers and goes on in the page, so a retry is answered", async () => {
    vi.useFakeTimers();
    try {
      let ended = 0;
      const silent = () => ({ postMessage() {}, addEventListener() {}, terminate: () => void ended++ }) as unknown as Worker;
      const c = createSearchClient({ createWorker: silent, fetch: serve(new Set()), timeoutMs: 100 });
      const first = c.loadMeta();
      await vi.advanceTimersByTimeAsync(20_000);
      expect(await first).toEqual({ ok: false, reason: "timeout" });
      expect(ended).toBe(1);
      const again = c.loadMeta();
      await vi.advanceTimersByTimeAsync(20_000);
      expect(await again).toMatchObject({ ok: true });
    } finally {
      vi.useRealTimers();
    }
  });

  /** A worker that answers the facts, then breaks. */
  const worker = (answers: boolean) => {
    const on: Record<string, (e?: unknown) => void> = {};
    const w = {
      postMessage(req: { id: number; type: string }) {
        if (answers && req.type === "meta") queueMicrotask(() => on.message({ data: { id: req.id, result: { ok: true, pieces: [] } } }));
      },
      addEventListener: (type: string, f: (e?: unknown) => void) => void (on[type] = f),
      terminate() {},
    };
    return { make: () => w as unknown as Worker, fail: () => on.error() };
  };

  it("close settles what waits, and nothing falls back to the page after it", async () => {
    const fetched = vi.fn(serve(new Set()));
    const w = worker(false);
    const c = createSearchClient({ createWorker: w.make, fetch: fetched });
    const waiting = c.loadMeta();
    c.close();
    expect(await waiting).toMatchObject({ ok: false });
    w.fail();
    expect(await c.loadText()).toMatchObject({ ok: false });
    await new Promise((r) => setTimeout(r, 10));
    expect(fetched).not.toHaveBeenCalled();
  });

  it("a replaced worker whose facts cannot be read again: a retry starts from them", async () => {
    const broken = new Set(["meta.json"]);
    const w = worker(true);
    const c = createSearchClient({ createWorker: w.make, fetch: serve(broken) });
    expect(await c.loadMeta()).toMatchObject({ ok: true });
    w.fail();
    await new Promise((r) => setTimeout(r, 10));
    broken.clear();
    expect(await c.loadText()).toEqual({ ok: true });
    expect(count(await c.search("אור"))).toBe(2);
  });
});
