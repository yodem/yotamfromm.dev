// E2 source gathering. Recorded fixtures only, no network: Sefaria search + v3 texts and Trove list/toc/read and
// GitHub repos/README were fetched once on 2026-10-24 (read only, trimmed); the Exa response is hand-built in the
// API's shape (example.org pages) because no Exa call is recorded into the repo.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  canonicalUrl,
  candidateQuotes,
  DEFAULT_CAPS,
  gatherSources,
  isTroveBookAllowed,
  markdownToText,
  toEvidenceEntries,
} from "../../src/lib/research/gather";
import { resolveTopic, TopicError } from "../../src/lib/research/topic";
import type { ExecLike, HttpLike, ResearchDeps, ResearchTopic } from "../../src/lib/research/types";
import { checkQuote, normalizeHebrew, sefariaTextFromResponse, sefariaUrl } from "../../scripts/content/quote-check";

const FX = path.join(__dirname, "../../scripts/content/research/fixtures");
const fx = (name: string): unknown => JSON.parse(fs.readFileSync(path.join(FX, name), "utf8"));
const quotes = { checkQuote, normalizeHebrew, sefariaTextFromResponse, sefariaUrl };

const TOPIC: ResearchTopic = {
  slug: "bilaam-daat-elyon",
  title: "בלעם ודעת עליון",
  mode: "together",
  queries: ["בלעם", "דעת עליון"],
  queriesEn: ["Balaam", "Talmud quotes"],
};

interface Calls {
  exec: string[][];
  http: Array<{ url: string; headers?: Record<string, string> }>;
}

function fakes(opts: { whoami?: unknown; exaStatus?: number } = {}): { exec: ExecLike; http: HttpLike; calls: Calls } {
  const calls: Calls = { exec: [], http: [] };
  const ok = (body: unknown) => ({ code: 0, stdout: JSON.stringify(body), stderr: "" });
  const exec: ExecLike = async (cmd, args) => {
    calls.exec.push([cmd, ...args]);
    const a = args.join(" ");
    if (cmd === "trove") {
      expect(args.slice(0, 2)).toEqual(["--no-session", "--json"]);
      if (a.includes("auth whoami")) return ok(opts.whoami ?? { emailKind: "personal" });
      if (a.includes("items list")) return ok(fx("trove-list.json"));
      if (a.includes("items toc")) return ok(fx("trove-toc-tanach.json"));
      if (a.includes("items read")) return ok(fx("trove-read-tanach-p61.json"));
    }
    if (cmd === "gh") {
      if (a.startsWith("api users/yodem/repos")) return ok(fx("github-repos.json"));
      if (a === "api repos/yodem/maagarim-reader/readme") return ok(fx("github-readme-maagarim-reader.json"));
      return { code: 1, stdout: "", stderr: "Not Found" };
    }
    return { code: 127, stdout: "", stderr: "unknown command" };
  };
  const res = (status: number, body: unknown) => ({ ok: status < 400, status, json: async () => body });
  const http: HttpLike = async (url, init) => {
    calls.http.push({ url, headers: init?.headers });
    if (url.startsWith("https://www.sefaria.org/api/search-wrapper")) return res(200, fx("sefaria-search.json"));
    if (url === sefariaUrl("Avodah Zarah 4b:1")) return res(200, fx("sefaria-text-avodah-zarah-4b1.json"));
    if (url.startsWith("https://www.sefaria.org/api/v3/texts/")) return res(404, { error: "not recorded" });
    if (url === "https://api.exa.ai/search") return res(opts.exaStatus ?? 200, fx("exa-search.json"));
    throw new Error(`unexpected request ${url}`);
  };
  return { exec, http, calls };
}

const deps = (over: Partial<ResearchDeps> = {}, f = fakes()): ResearchDeps => ({
  exec: f.exec,
  http: f.http,
  env: {},
  quotes,
  now: () => new Date("2026-10-24T12:00:00Z"),
  ...over,
});

describe("gatherSources", () => {
  it("collects every adapter for a together topic and writes a draft file", async () => {
    const f = fakes();
    const file = await gatherSources(TOPIC, deps({ env: { EXA_API_KEY: "test-key-not-real" } }, f));
    expect(file.status).toBe("draft");
    expect(file.version).toBe(1);
    expect(file.gatheredAt).toBe("2026-10-24T12:00:00.000Z");
    expect(Object.keys(file.adapters)).toEqual(["sefaria", "trove", "repo", "web"]);
    for (const k of ["sefaria", "trove", "repo", "web"] as const) expect(file.adapters[k]?.status).toBe("ok");
    for (const s of file.sources) {
      expect(s.ref).toBeTruthy();
      expect(s.summary.length).toBeLessThanOrEqual(DEFAULT_CAPS.summaryChars + 1);
      expect(s.quotes.length).toBeLessThanOrEqual(DEFAULT_CAPS.quotesPerSource);
    }
  });

  it("Sefaria: one source per ref (versions deduped), quotes cut from the fetched text and verbatim", async () => {
    const file = await gatherSources(TOPIC, deps({ only: ["sefaria"] }));
    const refs = file.sources.map((s) => s.ref);
    expect(refs).toEqual(["Avodah Zarah 4b:1", "Ein Yaakov, Sanhedrin 11:95"]);
    const az = file.sources[0];
    expect(az.date).toBe("450");
    expect(az.license).toBe("CC-BY-NC");
    expect(az.url).toBe("https://www.sefaria.org/Avodah_Zarah_4b%3A1");
    expect(az.quotes.length).toBe(1);
    // The quote is pointed: it came from the text the checker fetches, not the unpointed search snippet.
    expect(normalizeHebrew(az.quotes[0].text)).toContain(normalizeHebrew("דַּעַת עֶלְיוֹן"));
    const text = sefariaTextFromResponse(fx("sefaria-text-avodah-zarah-4b1.json"));
    expect(checkQuote(az.quotes[0].text, text).status).toBe("match");
    // A ref whose text could not be read keeps no quotes (never quoted from a snippet).
    expect(file.sources[1].quotes).toEqual([]);
  });

  it("Trove: personal account only, private books never read, quotes from the page", async () => {
    const f = fakes();
    const file = await gatherSources(TOPIC, deps({ only: ["trove"] }, f));
    const toc = f.calls.exec.find((c) => c.includes("toc"))!;
    const ids = toc[toc.length - 1].split(",");
    expect(ids).toContain("cmv96ploo0cgq0jlvcss88mib");
    expect(ids).not.toContain("cmv2pmm3d0kyb0jl95737rxlv"); // Personal · Projects & Journals
    expect(ids).not.toContain("cmsample0work0book0000000"); // Sefaria work material
    const read = f.calls.exec.find((c) => c.includes("read"))!;
    expect(read).toEqual(expect.arrayContaining(["--no-session", "cmv96ploo0cgq0jlvcss88mib", "--pages", "60,61"]));
    expect(file.sources).toHaveLength(1);
    const s = file.sources[0];
    expect(s.ref).toBe("cmv96ploo0cgq0jlvcss88mib:p61");
    expect(s.url).toBeNull();
    expect(s.quotes.length).toBeGreaterThan(0);
    const page = (fx("trove-read-tanach-p61.json") as { items: Array<{ pages: Array<{ content: string }> }> }).items[0]
      .pages[0].content;
    for (const q of s.quotes) {
      expect(normalizeHebrew(q.text, { niqqud: false })).toMatch(/בלעם|דעת|עליון/);
      expect(checkQuote(q.text, page).status).toBe("match");
      expect(q.text).not.toMatch(/[֑-֯]/); // no te'amim
    }
  });

  it("Trove: asks for tables of contents in batches of at most 50 ids (the CLI refuses more)", async () => {
    const f = fakes();
    const books = Array.from({ length: 120 }, (_, i) => ({ id: `book${i}`, title: `Reference book ${i}` }));
    const exec: ExecLike = async (cmd, args) => {
      if (cmd === "trove" && args.join(" ").includes("items list")) {
        f.calls.exec.push([cmd, ...args]);
        return { code: 0, stdout: JSON.stringify({ items: books }), stderr: "" };
      }
      return f.exec(cmd, args);
    };
    await gatherSources(TOPIC, deps({ only: ["trove"], exec }, f));
    const tocs = f.calls.exec.filter((c) => c.includes("toc"));
    const batches = tocs.map((c) => c[c.length - 1].split(","));
    expect(batches.map((b) => b.length)).toEqual([50, 50, 20]);
    expect(batches.flat()).toEqual(books.map((b) => b.id));
  });

  it("Trove: a non-personal account is skipped before any book is listed", async () => {
    const f = fakes({ whoami: { emailKind: "work" } });
    const file = await gatherSources(TOPIC, deps({ only: ["trove"] }, f));
    expect(file.adapters.trove).toMatchObject({ status: "skipped", count: 0 });
    expect(f.calls.exec.map((c) => c.join(" "))).toEqual(["trove --no-session --json auth whoami"]);
  });

  it("Repos: public, non-fork repos of the owner only; README quotes are verbatim", async () => {
    const file = await gatherSources({ ...TOPIC, mode: "developer" }, deps({ only: ["repo"] }));
    expect(file.sources.map((s) => s.title)).toEqual(["yodem/maagarim-reader"]);
    const s = file.sources[0];
    expect(s.ref).toBe("yodem/maagarim-reader:README.md");
    expect(s.date).toBe("2026-08-31");
    const body = fx("github-readme-maagarim-reader.json") as { content: string };
    const text = markdownToText(Buffer.from(body.content, "base64").toString("utf8"));
    for (const q of s.quotes) expect(checkQuote(q.text, text).status).toBe("match");
  });

  it("Web: a stub with no Exa key, and no request is made", async () => {
    const f = fakes();
    const file = await gatherSources(TOPIC, deps({ only: ["web"] }, f));
    expect(file.adapters.web).toMatchObject({ status: "stub", count: 0 });
    expect(f.calls.http).toEqual([]);
  });

  it("Web: dedupes URLs, drops private hosts and token links, withholds paywalled text, drops e-mails", async () => {
    const f = fakes();
    const file = await gatherSources(TOPIC, deps({ only: ["web"], env: { EXA_API_KEY: "test-key-not-real" } }, f));
    expect(f.calls.http).toHaveLength(1);
    expect(f.calls.http[0].headers?.["x-api-key"]).toBe("test-key-not-real");
    const urls = file.sources.map((s) => s.url);
    expect(urls).toEqual([
      "https://example.org/essays/balaam-and-moses",
      "https://jstor.org/stable/0000000",
      "https://example.com/contact-balaam",
    ]);
    expect(file.sources[0].quotes.length).toBeGreaterThan(0);
    expect(file.sources[0].date).toBe("2024-03-01");
    expect(file.sources[1]).toMatchObject({ quotesWithheld: "paywalled", quotes: [] });
    expect(JSON.stringify(file)).not.toContain("someone@example.com");
    expect(JSON.stringify(file)).not.toContain("test-key-not-real");
  });

  it("Web: an HTTP error is reported without the key and does not stop the other adapters", async () => {
    const f = fakes({ exaStatus: 401 });
    const file = await gatherSources(TOPIC, deps({ env: { EXA_API_KEY: "test-key-not-real" } }, f));
    expect(file.adapters.web?.status).toBe("error");
    expect(file.adapters.web?.note).not.toContain("test-key-not-real");
    expect(file.adapters.sefaria?.status).toBe("ok");
  });

  it("caps: the request cap stops the run and the per-adapter cap holds", async () => {
    const file = await gatherSources(TOPIC, deps({ only: ["sefaria"], caps: { maxRequests: 2 } }));
    // search + one text fetch, then the cap: the adapter errors out instead of making a third request.
    expect(file.adapters.sefaria?.status).toBe("error");
    const capped = await gatherSources(TOPIC, deps({ only: ["sefaria"], caps: { perAdapter: { ...DEFAULT_CAPS.perAdapter, sefaria: 1 } } }));
    expect(capped.sources).toHaveLength(1);
  });

  it("developer mode never queries Sefaria", async () => {
    const f = fakes();
    await gatherSources({ ...TOPIC, mode: "developer" }, deps({}, f));
    expect(f.calls.http.some((c) => c.url.includes("sefaria"))).toBe(false);
  });

  it("toEvidenceEntries maps kept quotes into the quote checker's input", async () => {
    const file = await gatherSources(TOPIC, deps({ only: ["sefaria", "trove"] }));
    const ev = toEvidenceEntries(file);
    expect(ev.find((e) => e.source.kind === "sefaria")?.source).toEqual({ kind: "sefaria", ref: "Avodah Zarah 4b:1" });
    const t = ev.find((e) => e.source.kind === "trove")!;
    expect(checkQuote(t.quote, t.source.text!).status).toBe("match");
  });
});

describe("helpers", () => {
  it("canonicalUrl strips tracking, rejects private and secret-bearing links", () => {
    expect(canonicalUrl("http://www.Example.org/a/?utm_source=x&b=1#top")).toBe("https://example.org/a?b=1");
    expect(canonicalUrl("https://docs.google.com/document/d/x")).toBeNull();
    expect(canonicalUrl("https://example.org/x?api_key=1")).toBeNull();
    expect(canonicalUrl("http://192.168.1.4/x")).toBeNull();
    expect(canonicalUrl("file:///etc/passwd")).toBeNull();
  });

  it("isTroveBookAllowed excludes journals, archives, Sefaria work and tests", () => {
    expect(isTroveBookAllowed({ title: "Personal · Projects & Journals" })).toBe(false);
    expect(isTroveBookAllowed({ title: "Personal · Archives" })).toBe(false);
    expect(isTroveBookAllowed({ title: "Sefaria Code Review & Writing Guidebook" })).toBe(false);
    expect(isTroveBookAllowed({ title: "X", shelves: [{ name: "Sefaria Knowledge" }] })).toBe(false);
    expect(isTroveBookAllowed({ title: "Test · Reference · Regex" })).toBe(false);
    expect(isTroveBookAllowed({ title: "תנ״ך (Tanach with Nikkud, Sefaria)" })).toBe(true);
    expect(isTroveBookAllowed({ title: "Personal · Jewish Studies Research" })).toBe(true);
  });

  it("candidateQuotes keeps only verbatim matches within the word caps", () => {
    const src = "Short one. Balaam spoke to the king of Moab at length about the oracles. Unrelated sentence here today.";
    const q = candidateQuotes(src, ["balaam"], DEFAULT_CAPS, quotes);
    expect(q.map((x) => x.text)).toEqual(["Balaam spoke to the king of Moab at length about the oracles."]);
    const long = Array.from({ length: 80 }, (_, i) => (i === 50 ? "Balaam" : `w${i}`)).join(" ");
    const cut = candidateQuotes(long, ["balaam"], DEFAULT_CAPS, quotes)[0];
    expect(cut.text.split(" ").length).toBe(DEFAULT_CAPS.quoteWords.max);
    expect(cut.text).toContain("Balaam");
  });

  it("a neighbour sentence with an email or a phone number never enters the saved passage", () => {
    const src = "Write to someone@example.com for details. Balaam spoke to the king of Moab at length about the oracles. Call 052-123-4567 now.";
    const [q] = candidateQuotes(src, ["balaam"], DEFAULT_CAPS, quotes);
    expect(q.text).toBe("Balaam spoke to the king of Moab at length about the oracles.");
    expect(q.passage).not.toMatch(/@|052/);
    expect(q.passage).toContain(q.text);
  });
});

describe("resolveTopic", () => {
  it("finds a backlog entry without a slug by its id (E1 ids are Latin slugs)", () => {
    const doc = { version: 1, topics: [{ id: "gap-kabbalah", topic: "קבלה", mode: "philosopher", status: "accepted" }] };
    expect(resolveTopic("gap-kabbalah", { topicsDoc: doc })).toMatchObject({ slug: "gap-kabbalah", mode: "philosopher" });
  });

  const doc = {
    topics: [
      { slug: "a-topic", topic: "בלעם", mode: "philosopher", status: "accepted", queries: ["בלעם"] },
      { slug: "proposed-one", topic: "נושא", mode: "philosopher", status: "מוצע" },
    ],
  };
  it("reads an accepted backlog entry", () => {
    expect(resolveTopic("a-topic", { topicsDoc: doc })).toMatchObject({ mode: "philosopher", queries: ["בלעם"], queriesEn: ["בלעם"] });
  });
  it("refuses a proposed topic, a bad slug and an unknown slug", () => {
    expect(() => resolveTopic("proposed-one", { topicsDoc: doc })).toThrow(TopicError);
    expect(() => resolveTopic("Bad Slug", { topicsDoc: doc })).toThrow(TopicError);
    expect(() => resolveTopic("missing", { topicsDoc: doc })).toThrow(/no topic/);
  });
  it("falls back to the run's meta.json and idea.md", () => {
    const t = resolveTopic("run-x", { meta: { mode: "developer" }, idea: "# כלי לבדיקת ציטוטים\n\nעוד" });
    expect(t).toMatchObject({ title: "כלי לבדיקת ציטוטים", mode: "developer", queries: ["כלי לבדיקת ציטוטים"] });
  });
});

describe("Trove rate limit (2026-11-20: 'Too many requests' failed the whole adapter)", () => {
  it("retries a throttled trove call and the adapter still succeeds", async () => {
    const f = fakes();
    let throttled = 0;
    const exec: ExecLike = async (cmd, args) => {
      if (cmd === "trove" && args.includes("list") && throttled < 1) {
        throttled++;
        return { code: 1, stdout: "", stderr: "Error: Too many requests — retry shortly" };
      }
      return f.exec(cmd, args);
    };
    const waits: number[] = [];
    const file = await gatherSources(TOPIC, deps({ only: ["trove"], exec, sleep: async (ms) => void waits.push(ms) }, f));
    expect(file.adapters.trove?.status).toBe("ok");
    expect(waits).toHaveLength(1);
  });

  it("stops after three throttled attempts and reports the adapter error", async () => {
    const f = fakes();
    let n = 0;
    const exec: ExecLike = async (cmd, args) => {
      if (cmd === "trove" && args.includes("list")) {
        n++;
        return { code: 1, stdout: "", stderr: "Error: Too many requests — retry shortly" };
      }
      return f.exec(cmd, args);
    };
    const waits: number[] = [];
    const file = await gatherSources(TOPIC, deps({ only: ["trove"], exec, sleep: async (ms) => void waits.push(ms) }, f));
    expect(file.adapters.trove?.status).toBe("error");
    expect(n).toBe(3);
    expect(waits).toHaveLength(2);
  });

  it("does not retry other trove errors, and the error names the subcommand", async () => {
    const f = fakes();
    const exec: ExecLike = async (cmd, args) =>
      cmd === "trove" && args.includes("list") ? { code: 1, stdout: "", stderr: "boom" } : f.exec(cmd, args);
    const waits: number[] = [];
    const file = await gatherSources(TOPIC, deps({ only: ["trove"], exec, sleep: async (ms) => void waits.push(ms) }, f));
    expect(file.adapters.trove?.status).toBe("error");
    expect(file.adapters.trove?.note ?? "").toContain("trove items list failed");
    expect(waits).toHaveLength(0);
  });
});
