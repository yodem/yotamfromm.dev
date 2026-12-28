// G17 and the cross-harness review (2026-10-24): nothing private reaches sources.json. Inline fixtures, no network.
import { describe, expect, it } from "vitest";
import { candidateQuotes, DEFAULT_CAPS, gatherSources, scrubSources } from "../../src/lib/research/gather";
import type { ExecLike, GatheredSource, HttpLike, ResearchDeps, ResearchTopic } from "../../src/lib/research/types";
import { checkQuote, normalizeHebrew, sefariaTextFromResponse, sefariaUrl } from "../../scripts/content/quote-check";

const quotes = { checkQuote, normalizeHebrew, sefariaTextFromResponse, sefariaUrl };
const TOPIC: ResearchTopic = { slug: "balaam-test", title: "בלעם", mode: "together", queries: ["בלעם"], queriesEn: ["Balaam"] };
const res = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
const noExec: ExecLike = async () => ({ code: 1, stdout: "", stderr: "off" });

function webDeps(results: unknown[]): ResearchDeps {
  const http: HttpLike = async (url) => {
    if (url === "https://api.exa.ai/search") return res({ results });
    throw new Error(`unexpected ${url}`);
  };
  return { exec: noExec, http, env: { EXA_API_KEY: "test-key" }, quotes, only: ["web"], now: () => new Date("2026-10-24T12:00:00Z") };
}

const SENT = "Balaam spoke to the king of Moab at length about the oracles.";

describe("neighbour sentences and the final passage", () => {
  it("a phone number in the sentence after the quote never enters the passage", () => {
    const [q] = candidateQuotes(`${SENT} Ring 052-123-4567 for the full text.`, ["balaam"], DEFAULT_CAPS, quotes);
    expect(q.text).toBe(SENT);
    expect(q.passage).toBe(SENT);
  });
});

describe("web sources", () => {
  it("a private title skips the source; a private summary is blanked", async () => {
    const file = await gatherSources(
      TOPIC,
      webDeps([
        { url: "https://example.org/a", title: "Notes for someone@example.com", text: SENT },
        { url: "https://example.org/b", title: "Balaam", summary: "Call 050-1234567 about Balaam", text: SENT },
      ]),
    );
    expect(file.sources.map((s) => s.url)).toEqual(["https://example.org/b"]);
    expect(file.sources[0].summary).toBe(SENT); // the private summary is passed over for the clean text
    expect(JSON.stringify(file)).not.toMatch(/@example\.com|050-1234567/);
  });

  it("a paywalled source keeps bibliographic metadata only: no summary, no quotes", async () => {
    const file = await gatherSources(
      TOPIC,
      webDeps([{ url: "https://www.jstor.org/stable/123", title: "Balaam in Numbers", summary: "Balaam spoke at length.", highlights: ["Balaam spoke."], text: SENT, publishedDate: "2001-01-01" }]),
    );
    expect(file.sources[0]).toMatchObject({ title: "Balaam in Numbers", summary: "", quotes: [], quotesWithheld: "paywalled", date: "2001-01-01" });
  });
});

describe("repo summaries", () => {
  it("an e-mail in a repo description never becomes the summary", async () => {
    const exec: ExecLike = async (cmd, args) => {
      if (cmd === "gh" && args[1]?.startsWith("users/yodem/repos")) {
        const repo = { name: "balaam-tools", full_name: "yodem/balaam-tools", html_url: "https://github.com/yodem/balaam-tools", description: "Balaam tools, ask me@private.dev", private: false, fork: false, visibility: "public", pushed_at: "2026-10-01T00:00:00Z" };
        return { code: 0, stdout: JSON.stringify([repo]), stderr: "" };
      }
      return { code: 1, stdout: "", stderr: "Not Found" };
    };
    const file = await gatherSources(TOPIC, { exec, http: async () => res({}), env: {}, quotes, only: ["repo"] });
    expect(file.sources).toHaveLength(1);
    expect(file.sources[0].summary).toBe("balaam-tools");
    expect(JSON.stringify(file.sources)).not.toContain("private.dev");
  });
});

describe("scrubSources: the final pass over every persisted field", () => {
  const base: GatheredSource = { id: "trove:x:p1", kind: "trove", ref: "x:p1", url: null, title: "ספר, עמ' 1", date: null, summary: "תקציר", quotes: [] };
  it("drops private titles and refs, blanks private summaries, and never keeps a private quote or passage", () => {
    const out = scrubSources([
      { ...base, id: "a", title: "יומן של someone@example.com" },
      { ...base, id: "b", url: "https://example.org/u/someone@example.com" },
      { ...base, id: "c", summary: "טלפון 0521234567" },
      {
        ...base,
        id: "d",
        quotes: [
          { text: "ציטוט נקי", status: "match", verified: true, passage: "ציטוט נקי. כתבו ל-a@b.co" },
          { text: "ציטוט עם 052-123-4567", status: "match", verified: true, passage: "x" },
        ],
      },
    ]);
    expect(out.map((s) => s.id)).toEqual(["c", "d"]);
    expect(out[0].summary).toBe("");
    expect(out[1].quotes).toEqual([{ text: "ציטוט נקי", status: "match", verified: true, passage: "ציטוט נקי" }]);
  });

  it("a long URL slug is not mistaken for a key", () => {
    const out = scrubSources([{ ...base, kind: "web", url: "https://example.org/the-philosophy-of-hegel-and-kierkegaard-today", ref: "https://example.org/the-philosophy-of-hegel-and-kierkegaard-today" }]);
    expect(out).toHaveLength(1);
  });
});
