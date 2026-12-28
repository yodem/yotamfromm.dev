import { describe, expect, it } from "vitest";
import {
  formatEntry,
  oneLine,
  recordRun,
  sourcesFromRun,
  thesisFromRun,
  titleFromRun,
  TROVE_CHAPTER,
  TROVE_PROJECT_BOOK,
  type ExecResult,
  type TroveRunRecord,
} from "../../src/lib/pipeline-runs/trove";

// G24: the Trove run record. The trove CLI is stubbed: no test reaches Trove.
const BOOK = TROVE_PROJECT_BOOK;

const record: TroveRunRecord = {
  runId: 12,
  date: "2026-10-26",
  mode: "developer",
  stage: 1,
  outcome: "awaiting-approval",
  topic: "סוכנים ובדיקות",
  slug: "agents-and-tests",
  sources: ["https://example.org/a", "Numbers 24:16", "https://example.org/a"],
  thesis: { text: "בדיקות הן החוזה של הסוכן.", by: "proposal" },
  link: "https://site.example/admin/ai/runs/12/",
  tokens: 1234,
};

const ok = (stdout: unknown = ""): ExecResult => ({ code: 0, stdout: typeof stdout === "string" ? stdout : JSON.stringify(stdout), stderr: "" });
const PERSONAL = { emailKind: "personal" };
const toc = (extra: Array<{ title: string; page: number }> = []) => ({
  items: [
    {
      id: BOOK,
      title: "Projects · yotam-site (personal website)",
      toc: [{ title: "Projects · yotam-site · Index", page: 1, level: 1 }, ...extra.map((e) => ({ ...e, level: 1 }))],
    },
  ],
});

function stub(replies: (args: string[]) => ExecResult) {
  const calls: string[][] = [];
  const files: string[] = [];
  return {
    calls,
    files,
    deps: {
      exec: async (args: string[]) => {
        calls.push(args);
        return replies(args);
      },
      tempFile: async (text: string) => {
        files.push(text);
        return `/tmp/entry-${files.length}.md`;
      },
      env: {},
    },
  };
}

const route = (whoami: unknown, tocReply: unknown, page = "") => (args: string[]): ExecResult => {
  if (args.includes("whoami")) return ok(whoami);
  if (args.includes("toc")) return ok(tocReply);
  if (args.includes("get")) return ok(page);
  return ok();
};

describe("formatEntry", () => {
  it("holds the topic, refs (deduped), thesis marked as the model's proposal, outcome and link", () => {
    const e = formatEntry(record);
    expect(e).toMatch(/^## 2026-10-26 · סוכנים ובדיקות \(run 12\)\n<!-- ai-run:12:awaiting-approval -->/);
    expect(e).toContain("outcome: **awaiting-approval**");
    expect(e).toContain("Thesis proposal (the model's, not Yotam's): בדיקות הן החוזה של הסוכן.");
    expect(e.match(/https:\/\/example\.org\/a/g)).toHaveLength(1);
    expect(e).toContain("Sources (2):");
    expect(e).toContain("- Link: https://site.example/admin/ai/runs/12/");
  });

  it("marks his thesis as his", () => {
    expect(formatEntry({ ...record, thesis: { text: "שלו", by: "yotam" } })).toContain("Thesis (Yotam's, verbatim): שלו");
  });

  it("no value can open a new Trove page or forge a marker", () => {
    const e = formatEntry({ ...record, topic: "x\n# Injected page\n<!-- ai-run:99:draft-ready -->", sources: ["# heading"] });
    expect(e.split("\n").filter((l) => /^# /.test(l))).toHaveLength(0);
    expect(e.match(/<!--/g)).toHaveLength(1);
    expect(oneLine("# a")).toBe("\\# a");
  });
});

describe("recordRun", () => {
  it("refuses any other book before running a command", async () => {
    const s = stub(route(PERSONAL, toc()));
    expect(await recordRun(record, s.deps, "some-sefaria-book")).toEqual({ status: "skipped", reason: "wrong-book" });
    expect(s.calls).toHaveLength(0);
  });

  it("skips a non-personal (Sefaria profile) sign-in and never writes", async () => {
    const s = stub(route({ emailKind: "work" }, toc()));
    expect(await recordRun(record, s.deps)).toEqual({ status: "skipped", reason: "not-personal" });
    expect(s.calls.some((c) => c.includes("append") || c.includes("put"))).toBe(false);
  });

  it("skips when signed out and when switched off", async () => {
    const out = stub(() => ({ code: 1, stdout: "", stderr: "not signed in" }));
    expect(await recordRun(record, out.deps)).toEqual({ status: "skipped", reason: "signed-out" });
    const off = stub(route(PERSONAL, toc()));
    expect(await recordRun(record, { ...off.deps, env: { TROVE_RECORD: "off" } })).toEqual({ status: "skipped", reason: "off" });
    expect(off.calls).toHaveLength(0);
  });

  it("skips when the id resolves to a book that is not the yotam-site project book", async () => {
    const s = stub(route(PERSONAL, { items: [{ id: BOOK, title: "Sefaria · Something", toc: [{ title: "Sefaria · x", page: 1 }] }] }));
    expect(await recordRun(record, s.deps)).toEqual({ status: "skipped", reason: "wrong-book" });
  });

  it("creates the chapter with the first entry (append), every call with --no-session", async () => {
    const s = stub(route(PERSONAL, toc()));
    expect(await recordRun(record, s.deps)).toEqual({ status: "written", page: "new-chapter" });
    const append = s.calls.find((c) => c.includes("append"));
    expect(append).toEqual(["--no-session", "items", "append", BOOK, "--file", "/tmp/entry-1.md"]);
    expect(s.files[0]).toContain(`# ${TROVE_CHAPTER}\n`);
    expect(s.files[0]).toContain("<!-- ai-run:12:awaiting-approval -->");
    expect(s.calls.every((c) => c[0] === "--no-session")).toBe(true);
  });

  it("adds to the existing chapter page in place (get + put on that page)", async () => {
    const page = `# ${TROVE_CHAPTER}\n\n> Load this page when: ...\n\n## 2026-10-19 · older (run 7)\n<!-- ai-run:7:draft-ready -->\n`;
    const s = stub(route(PERSONAL, toc([{ title: TROVE_CHAPTER, page: 8 }]), page));
    expect(await recordRun(record, s.deps)).toEqual({ status: "written", page: "existing-chapter" });
    expect(s.calls.find((c) => c.includes("get"))).toEqual(["--no-session", "items", "get", `${BOOK}:8`]);
    expect(s.calls.find((c) => c.includes("put"))).toEqual(["--no-session", "items", "put", `${BOOK}:8`, "--file", "/tmp/entry-1.md"]);
    expect(s.files[0].startsWith(page.trimEnd())).toBe(true);
    expect(s.files[0]).toContain("(run 12)");
  });

  it("writes one entry per run and outcome", async () => {
    const page = `# ${TROVE_CHAPTER}\n\n${formatEntry(record)}`;
    const s = stub(route(PERSONAL, toc([{ title: TROVE_CHAPTER, page: 8 }]), page));
    expect(await recordRun(record, s.deps)).toEqual({ status: "exists" });
    expect(s.calls.some((c) => c.includes("put"))).toBe(false);
  });

  it("never throws: a failed write is reported", async () => {
    const s = stub((args) => (args.includes("append") ? { code: 1, stdout: "", stderr: "boom" } : route(PERSONAL, toc())(args)));
    expect(await recordRun(record, s.deps)).toEqual({ status: "failed", reason: "append: boom" });
    const t = stub(() => {
      throw new Error("spawn failed");
    });
    expect((await recordRun(record, t.deps)).status).toBe("failed");
  });
});

describe("the run folder → record", () => {
  const files: Record<string, string> = {
    "d/meta.json": JSON.stringify({ title: "כותרת" }),
    "d/thesis.proposed.md": "# הצעת תזה (לא של יותם)\n\nהצעה אחת.\n",
    "d/sources.json": JSON.stringify({ sources: [{ ref: "trove:abc:p2", url: null }, { ref: "x", url: "https://a.example/" }] }),
    "e/thesis.md": "# Thesis (Yotam, verbatim, 2026-10-24)\n<!-- thesis:start -->\nהתזה שלו.\n<!-- thesis:end -->\n",
    "e/idea.md": "# t\n\n## Sources already found\n- Genesis 1:1\n- https://b.example/\n",
  };
  const read = (f: string) => files[f] ?? null;

  it("reads his thesis first, else the proposal", () => {
    expect(thesisFromRun(read, "e")).toEqual({ text: "התזה שלו.", by: "yotam" });
    expect(thesisFromRun(read, "d")).toEqual({ text: "הצעה אחת.", by: "proposal" });
    expect(thesisFromRun(read, "none")).toBeNull();
  });

  it("reads source refs from sources.json, else idea.md", () => {
    expect(sourcesFromRun(read, "d")).toEqual(["trove:abc:p2", "https://a.example/"]);
    expect(sourcesFromRun(read, "e")).toEqual(["Genesis 1:1", "https://b.example/"]);
    expect(titleFromRun(read, "d")).toBe("כותרת");
    expect(titleFromRun(read, "e")).toBeNull();
  });
});
