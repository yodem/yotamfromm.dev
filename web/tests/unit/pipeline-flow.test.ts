// The deterministic steps of the /content pipeline: mode routing, the thesis gate, the rewrite-once rule for
// citations, the Developer fact check, the drafting provider switch, the draft writer and publish-check.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ContentItem } from "@/lib/schema";
import {
  NEEDS_REVIEW,
  applyCiteDecisions,
  checksFor,
  decideParagraph,
  paragraphVerdicts,
} from "../../scripts/content/cite-pass";
import { checkThesisVerbatim } from "../../scripts/content/thesis";
import { checkDeveloperFacts, extractClaims, loadApprovedFacts } from "../../scripts/content/fact-check";
import { selectDraftingProvider, geminiAdapter } from "../../scripts/content/provider";
import { buildDraftItem, unregisteredDraftTags } from "../../scripts/content/draft-item";
import { publishCheck } from "../../scripts/content/publish-check";
import { diffParagraphs } from "../../scripts/content/revise";
import { VOICE_MODES, checkVoiceProfile, readVoiceBook, voiceFile } from "../../scripts/content/voice-book";
import { extractQuotes, normalizeHebrew } from "../../scripts/content/quote-check";

const deps = { extract: extractQuotes, normalize: (s: string) => normalizeHebrew(s) };

describe("checksFor (mode routing)", () => {
  it("philosopher: citation check only", () => {
    expect(checksFor("philosopher")).toEqual({ citations: true, facts: false });
  });
  it("developer: fact check against repos and approved CV facts instead of citations", () => {
    expect(checksFor("developer")).toEqual({ citations: false, facts: true });
  });
  it("together: both, because it quotes Jewish texts and makes technical claims", () => {
    expect(checksFor("together")).toEqual({ citations: true, facts: true });
  });
});

describe("checkThesisVerbatim", () => {
  const captured = "ההשגה השכלית אינה התכלית, היא הסף.";
  it("passes when the draft states the thesis exactly as Yotam wrote it", () => {
    expect(checkThesisVerbatim(captured, `פתיחה.\n\n${captured}\n\nהמשך.`).ok).toBe(true);
  });
  it("fails on any change of wording, even one letter", () => {
    expect(checkThesisVerbatim(captured, "ההשגה השכלית אינה התכלית, היא רק הסף.").ok).toBe(false);
  });
  it("tolerates only line wrapping and surrounding whitespace", () => {
    expect(checkThesisVerbatim(`  ${captured}\n`, "ההשגה השכלית אינה\nהתכלית, היא הסף.").ok).toBe(true);
  });
  it("fails when no thesis was captured from Yotam", () => {
    expect(checkThesisVerbatim("", "anything").ok).toBe(false);
  });
});

describe("decideParagraph (rewrite once, then mark)", () => {
  it("keeps a paragraph whose quotes all verified", () => {
    expect(decideParagraph({ failing: 0 }, 0)).toBe("ok");
  });
  it("asks for one rewrite on the first failure", () => {
    expect(decideParagraph({ failing: 1 }, 0)).toBe("rewrite");
  });
  it("marks [NEEDS REVIEW] when the rewrite still fails", () => {
    expect(decideParagraph({ failing: 2 }, 1)).toBe("needs-review");
    expect(decideParagraph({ failing: 1 }, 5)).toBe("needs-review");
  });
});

describe("paragraphVerdicts and applyCiteDecisions", () => {
  const draft = "פסקה א ״אבג דהו״ (מקור).\n\nפסקה ב בלי ציטוט.\n\nפסקה ג ״זחט יכל״.";
  const results = [
    // The draft cites "(מקור)", so the evidence must vouch for that citation (review fix, 2026-10-23).
    { quote: "אבג דהו", verified: true, citation: "מקור" },
    { quote: "זחט יכל", verified: false },
  ];
  it("fails a paragraph that has a quote with no verified evidence entry", () => {
    const v = paragraphVerdicts(draft, results, deps);
    expect(v.map((p) => p.failing)).toEqual([0, 0, 1]);
  });
  it("passes a shorter excerpt of a verified quote (whole words only)", () => {
    const v = paragraphVerdicts("שם: ״שֹׁמֵעַ אִמְרֵי אֵל״ וגם ״מֵעַ אִמְרֵי״.", [{ quote: "נְאֻם שֹׁמֵעַ אִמְרֵי אֵל", verified: true }], deps);
    expect(v[0].failingQuotes).toEqual(["מֵעַ אִמְרֵי"]);
  });
  it("fails a quote that appears in the draft but not in the evidence at all", () => {
    const v = paragraphVerdicts("״קוף לוי ברק״ שם.", [], deps);
    expect(v[0].failing).toBe(1);
  });
  it("appends the marker to failing paragraphs on the second attempt only", () => {
    const first = applyCiteDecisions(draft, results, 0, deps);
    expect(first.rewrite).toEqual([2]);
    expect(first.markdown).not.toContain(NEEDS_REVIEW);
    const second = applyCiteDecisions(draft, results, 1, deps);
    expect(second.rewrite).toEqual([]);
    expect(second.markdown.split("\n\n")[2]).toBe(`פסקה ג ״זחט יכל״. ${NEEDS_REVIEW}`);
    expect(second.markdown.split("\n\n")[0]).not.toContain(NEEDS_REVIEW);
  });
  it("does not mark the same paragraph twice", () => {
    const once = applyCiteDecisions(draft, results, 1, deps).markdown;
    expect(applyCiteDecisions(once, results, 1, deps).markdown.split(NEEDS_REVIEW).length - 1).toBe(1);
  });
});

describe("Developer fact check", () => {
  const facts = loadApprovedFacts({
    facts: [
      { id: "f1", text: "Built academic-writer, a Claude Code plugin", status: "approved" },
      { id: "f2", text: "Ran 2 pre-registered trials, 1.6 to 2.6 times less cost", status: "approved" },
      { id: "f3", text: "Leads a team of 40 engineers", status: "draft" },
    ],
  });
  it("keeps only approved facts", () => {
    expect(facts.map((f) => f.id)).toEqual(["f1", "f2"]);
  });
  it("tolerates a missing or unknown cv-facts file (no facts, so every number is flagged)", () => {
    expect(loadApprovedFacts(undefined)).toEqual([]);
    expect(loadApprovedFacts({ nonsense: true })).toEqual([]);
    expect(loadApprovedFacts([{ id: "x", text: "y 3", status: "approved" }])).toHaveLength(1);
  });
  it("extracts numbers, percentages and multipliers as claims", () => {
    const c = extractClaims("חסכתי 40% מהזמן, פי 2.5 מהר יותר, ב-3 ימים ו-1.6×.");
    expect(c.map((x) => x.value)).toEqual(["40%", "2.5", "3", "1.6"]);
  });
  it("ignores numbers inside code and dates", () => {
    expect(extractClaims("הרצתי `node 22` ב-2026-10-22.")).toEqual([]);
  });
  it("ignores citation page numbers (his citation style, from the Bilaam post)", () => {
    const lines = [
      "הוא קובע (בן מימון, מורה נבוכים, עמ' 69) שכל אמירה אלוהית היא עניין שכלי.",
      "וזוהי דרגת הנביאים (בן מימון, מורה נבוכים, עמ׳ 181).",
      "הסגולה המוסרית נקנית בהרגל ובפעולה (אתיקה ניקומאכית, ב, 1).",
      "ראו (Guide, p. 12) ו-(שם, 184).",
    ].join("\n");
    expect(extractClaims(lines)).toEqual([]);
  });
  it("ignores list markers, numbered headings and footnote references", () => {
    expect(extractClaims("## 1. השאלה\n\n1. צעד ראשון\n2) צעד שני\nטענה.[^3]\n\n[^3]: הערה.")).toEqual([]);
  });
  it("still flags numeric claims written in parentheses", () => {
    expect(extractClaims("העלות ירדה (פי 2.6) ו-(40% פחות זמן).").map((c) => c.value)).toEqual(["2.6", "40%"]);
  });
  it("passes numbers that appear in an approved fact or a cited repo excerpt", () => {
    const r = checkDeveloperFacts("העלות ירדה פי 2.6, ב-2 ניסויים.", facts, []);
    expect(r.unverified).toEqual([]);
    const r2 = checkDeveloperFacts("47 בדיקות עוברות.", facts, [{ ref: "yodem/academic-writer/README.md", text: "47 tests" }]);
    expect(r2.unverified).toEqual([]);
    const r3 = checkDeveloperFacts("MCP server עם 16 כלים.", facts, [{ ref: "elad12390/web-research-assistant/README.md", text: "Includes 16 tools, 4 resources, and 5 prompts" }]);
    expect(r3.unverified).toEqual([]);
  });
  it("flags a number from an unapproved fact (no invented or disputed figures)", () => {
    const r = checkDeveloperFacts("אני מוביל צוות של 40 מהנדסים.", facts, []);
    expect(r.unverified.map((c) => c.value)).toEqual(["40"]);
  });
});

describe("selectDraftingProvider", () => {
  it("defaults to Claude", () => {
    expect(selectDraftingProvider({})).toBe("claude");
  });
  it("refuses Gemini while the adapter is off", () => {
    expect(() => selectDraftingProvider({ CONTENT_DRAFT_PROVIDER: "gemini" })).toThrow(/Gemini adapter is off/);
  });
  it("selects Gemini only with the adapter switched on and a key present", () => {
    expect(() =>
      selectDraftingProvider({ CONTENT_DRAFT_PROVIDER: "gemini", CONTENT_GEMINI_ENABLED: "1" }),
    ).toThrow(/GEMINI_API_KEY/);
    expect(
      selectDraftingProvider({ CONTENT_DRAFT_PROVIDER: "gemini", CONTENT_GEMINI_ENABLED: "1", GEMINI_API_KEY: "x" }),
    ).toBe("gemini");
  });
  it("rejects an unknown provider", () => {
    expect(() => selectDraftingProvider({ CONTENT_DRAFT_PROVIDER: "gpt" })).toThrow(/unknown/);
  });
  it("the Gemini adapter makes no call while off", async () => {
    await expect(geminiAdapter.draft({ prompt: "x" }, {})).rejects.toThrow(/off/);
  });
});

describe("buildDraftItem", () => {
  const base = {
    mode: "philosopher" as const,
    type: "post" as const,
    slug: "bilaam-test",
    title: "בין בלעם למשה",
    summary: "תקציר",
    category: "רמב״ם",
    tags: ["מורה נבוכים"],
    body: "גוף הטקסט.",
    publishedAt: "2026-10-22",
    run: "content-runs/bilaam-test",
  };
  it("always writes status: draft and a pipeline source note, validated by the shared schema", () => {
    const { path, markdown, item } = buildDraftItem(base, ContentItem);
    expect(path).toBe("web/content/items/philosopher/bilaam-test.md");
    expect(item.status).toBe("draft");
    expect(item.source).toEqual({ kind: "pipeline", ref: "content-runs/bilaam-test", note: expect.any(String) });
    expect(markdown.startsWith("---\n")).toBe(true);
    expect(markdown).toContain("status: draft");
    expect(markdown.trimEnd().endsWith("גוף הטקסט.")).toBe(true);
  });
  it("refuses any attempt to publish", () => {
    expect(() => buildDraftItem({ ...base, status: "published" } as never, ContentItem)).toThrow(/draft/);
  });
  it("rejects a slug that could escape the items folder", () => {
    expect(() => buildDraftItem({ ...base, slug: "../x" }, ContentItem)).toThrow(/slug/);
  });
  it("rejects frontmatter the schema rejects", () => {
    expect(() => buildDraftItem({ ...base, category: "" }, ContentItem)).toThrow();
  });
  const registry = { developer: ["cli"], together: ["cli"], philosopher: ["מורה נבוכים"] };
  it("accepts registered tags", () => {
    expect(buildDraftItem(base, ContentItem, registry).item.tags).toEqual(["מורה נבוכים"]);
  });
  it("rejects an unregistered tag with a message that says to register it first", () => {
    expect(() => buildDraftItem({ ...base, tags: ["מורה נבוכים", "חדש"] }, ContentItem, registry)).toThrow(
      /unregistered tag.*חדש.*Register them in web\/content\/tags\.json first/s,
    );
  });
  it("checks the mode's own list: a developer tag is unregistered for philosopher", () => {
    expect(unregisteredDraftTags(registry, "philosopher", ["cli"])).toEqual(["cli"]);
  });
  it("writes developer drafts in English and the other modes in Hebrew (R-DW-01)", () => {
    const dev = { ...base, mode: "developer" as const, category: "knowledge-systems" };
    expect(buildDraftItem(dev, ContentItem).item.lang).toBe("en");
    expect(buildDraftItem(base, ContentItem).item.lang).toBe("he");
    expect(buildDraftItem({ ...base, mode: "together" as const, category: "judaism-and-technology" }, ContentItem).item.lang).toBe("he");
  });
});

describe("publishCheck", () => {
  const ok = {
    item: { status: "draft", mode: "philosopher", source: { kind: "pipeline", ref: "content-runs/x" } },
    body: "טקסט נקי.",
    thesis: { ok: true },
    evidence: [{ id: "e1", verified: true }],
    facts: undefined,
    layout: { ok: true } as { ok: boolean; detail?: string } | undefined,
    unpublishedLinks: [] as string[] | undefined,
    recheckQuotes: (body: string, ev: Array<{ quote: string; verified: boolean; citation?: string }>) =>
      paragraphVerdicts(body, ev, deps),
  };
  it("passes a clean draft and never changes its status", () => {
    const r = publishCheck(ok);
    expect(r.blockers).toEqual([]);
    expect(r.ready).toBe(true);
    expect(ok.item.status).toBe("draft");
  });
  it("blocks on a [NEEDS REVIEW] marker", () => {
    expect(publishCheck({ ...ok, body: `x ${NEEDS_REVIEW}` }).blockers.join()).toMatch(/NEEDS REVIEW/);
    expect(publishCheck({ ...ok, unpublishedLinks: ["/developer/blog/x/"] }).blockers.join()).toMatch(/unpublished items: \/developer\/blog\/x\//);
    expect(publishCheck({ ...ok, unpublishedLinks: undefined }).blockers.join()).toMatch(/were not checked/);
  });
  it("blocks on an unverified quote", () => {
    expect(publishCheck({ ...ok, evidence: [{ id: "e2", verified: false }] }).ready).toBe(false);
  });
  it("blocks an item that is not a draft, or has no source", () => {
    expect(publishCheck({ ...ok, item: { ...ok.item, status: "published" } }).ready).toBe(false);
    expect(publishCheck({ ...ok, item: { status: "draft", mode: "philosopher" } }).ready).toBe(false);
  });
  it("blocks when the thesis check failed", () => {
    expect(publishCheck({ ...ok, thesis: { ok: false } }).ready).toBe(false);
  });
  it("needs the fact-check result for developer and together items", () => {
    const dev = { ...ok, item: { ...ok.item, mode: "developer" }, evidence: undefined };
    expect(publishCheck(dev).ready).toBe(false);
    expect(publishCheck({ ...dev, facts: { unverified: [] } }).ready).toBe(true);
    expect(publishCheck({ ...dev, facts: { unverified: [{ value: "40" }] } }).ready).toBe(false);
    const together = { ...ok, item: { ...ok.item, mode: "together" }, facts: { unverified: [] } };
    expect(publishCheck(together).ready).toBe(true);
    expect(publishCheck({ ...together, evidence: undefined }).ready).toBe(false);
  });
  it("blocks until the draft's page passed the layout check (kant-songs-gadfly-chorus, 2026-11-06)", () => {
    expect(publishCheck({ ...ok, layout: undefined }).blockers.join()).toMatch(/layout check has not run/);
    const failed = publishCheck({ ...ok, layout: { ok: false, detail: "page scrolls sideways" } });
    expect(failed.ready).toBe(false);
    expect(failed.blockers.join()).toMatch(/layout check failed: page scrolls sideways/);
  });
});

describe("diffParagraphs (revise learns from Yotam's rewrites)", () => {
  it("pairs paragraphs and reports rewritten, deleted and added ones", () => {
    const d = diffParagraphs("א\n\nב\n\nג", "א\n\nב שונה\n\nג\n\nד");
    expect(d).toEqual([
      { kind: "rewritten", before: "ב", after: "ב שונה" },
      { kind: "added", after: "ד" },
    ]);
    expect(diffParagraphs("א\n\nב", "א")).toEqual([{ kind: "deleted", before: "ב" }]);
  });
  it("reports nothing when he changed nothing", () => {
    expect(diffParagraphs("א\n\nב", "א\n\n\nב\n")).toEqual([]);
  });
});

describe("the voice files are copies of the voice book", () => {
  const page = (title: string, body: string) => `# Voice · ${title}\n\n> Load this page when: x.\n\n${body}\n`;
  const titles = ["Start here: which page", "Shared ground", "Hebrew posts", "Facebook and LinkedIn", "English developer posts", "Books"];
  const book = titles.map((t) => page(t, `text of ${t}\n\n## Inner\n\n- rule`)).join("\n");

  it("each file has the ground first and the pages of its kind, one level down, without load lines or other kinds", () => {
    const file = voiceFile("developer", book);
    expect(file.match(/^## .+$/gm)).toEqual(["## Shared ground", "## English developer posts", "## Facebook and LinkedIn"]);
    expect(file).toContain("### Inner");
    expect(file).not.toContain("Load this page");
    expect(file).not.toContain("text of Books");
    for (const mode of VOICE_MODES) expect(checkVoiceProfile(mode, voiceFile(mode, book))).toEqual({ populated: true, reasons: [] });
  });
  it("a missing page stops the pull", () => {
    expect(() => voiceFile("philosopher", book.replace("Voice · Hebrew posts", "Voice · Posts"))).toThrow('no page "Voice · Hebrew posts"');
  });
  it("a missing, hand-made or cut file is no profile", () => {
    expect(checkVoiceProfile("together", undefined).reasons).toEqual(["missing"]);
    expect(checkVoiceProfile("together", "# Voice profile: x\n").reasons).toEqual(["not_a_copy_of_the_voice_book", "missing_part"]);
    expect(checkVoiceProfile("together", voiceFile("developer", book)).reasons).toEqual(["missing_part"]);
    expect(checkVoiceProfile("together", voiceFile("together", book).replace("- rule", "- another rule")).reasons).toEqual(["changed_by_hand"]);
  });
  it("reads every page, and every part of a long one", () => {
    const calls: string[] = [];
    const text = readVoiceBook((args) => {
      calls.push(args.slice(3, -2).join(" "));
      const n = Number(args[4]);
      const part = args.includes("--part") ? Number(args[6]) : 1;
      return JSON.stringify({
        items: [{ pageCount: 2, pages: [{ pageNum: n, content: `${n}.${part} `, part, parts: n === 2 ? 2 : 1 }], next: n === 2 && part === 1 ? { pages: "2", part: 2 } : null }],
      });
    });
    expect(text).toBe("1.1 \n2.1 2.2 ");
    expect(calls).toEqual(["--pages 1", "--pages 2", "--pages 2 --part 2"]);
    expect(() => readVoiceBook(() => JSON.stringify({ items: [{ pageCount: 1, pages: [{ pageNum: 1, content: "x", part: 1, parts: 2 }], next: null }] }))).toThrow("wrong part");
  });
  it("the committed copies are full copies", () => {
    for (const mode of VOICE_MODES) {
      expect(checkVoiceProfile(mode, readFileSync(path.resolve(__dirname, `../../../voice/${mode}.md`), "utf8")).populated).toBe(true);
    }
  });
});

describe("review fixes: elision boundaries in verified evidence", () => {
  const ev = [{ quote: "אבג דהו [...] זחט יכל", verified: true }];
  const failing = (md: string) => paragraphVerdicts(md, ev, deps)[0].failing;
  it("does not let a contiguous quote cross an elision in the evidence", () => {
    expect(failing("״אבג דהו זחט יכל״.")).toBe(1);
    expect(failing("״דהו זחט״.")).toBe(1);
  });
  it("still passes quotes that keep the elision or stay inside one segment", () => {
    expect(failing("״אבג דהו [...] זחט״.")).toBe(0);
    expect(failing("״אבג [...] דהו״.")).toBe(0);
    expect(failing("״זחט יכל״.")).toBe(0);
  });
});

describe("review fixes: a quote's citation must match its evidence", () => {
  const ev = [{ quote: "עין טובה ורוח נמוכה", verified: true, citation: "פרקי אבות, ה, יט" }];
  it("fails verified wording attributed to an unrelated source", () => {
    expect(paragraphVerdicts("״עין טובה ורוח נמוכה״ (קהלת, ד, ט).", ev, deps)[0].failing).toBe(1);
  });
  it("passes the same wording with its own citation (punctuation ignored)", () => {
    expect(paragraphVerdicts("״עין טובה ורוח נמוכה״ (פרקי אבות ה, יט).", ev, deps)[0].failing).toBe(0);
  });
  it("an evidence entry without a citation cannot vouch for a cited quote", () => {
    const bare = [{ quote: "עין טובה ורוח נמוכה", verified: true }];
    expect(paragraphVerdicts("״עין טובה ורוח נמוכה״ (פרקי אבות, ה, יט).", bare, deps)[0].failing).toBe(1);
  });
  it("(שם) takes the previous quote's citation, and fails when there is none", () => {
    const two = [...ev, { quote: "רוח נמוכה", verified: true, citation: "פרקי אבות, ה, יט" }];
    expect(paragraphVerdicts("״עין טובה ורוח נמוכה״ (פרקי אבות, ה, יט) ו״רוח נמוכה״ (שם).", two, deps)[0].failing).toBe(0);
    expect(paragraphVerdicts("״רוח נמוכה״ (שם).", two, deps)[0].failing).toBe(1);
  });
});

describe("review fixes: publishCheck rechecks quotes in the current body", () => {
  const base = {
    item: { status: "draft", mode: "philosopher", source: { kind: "pipeline", ref: "content-runs/x" } },
    thesis: { ok: true },
    layout: { ok: true },
    unpublishedLinks: [] as string[],
    recheckQuotes: (body: string, ev: Array<{ quote: string; verified: boolean; citation?: string }>) =>
      paragraphVerdicts(body, ev, deps),
  };
  it("blocks an invented quote even when the saved evidence is empty", () => {
    const r = publishCheck({ ...base, body: "כתוב ״מילים שלא נאמרו מעולם״ שם.", evidence: [] });
    expect(r.ready).toBe(false);
    expect(r.blockers.join()).toMatch(/מילים שלא נאמרו מעולם/);
  });
  it("blocks a quote added after the citation check", () => {
    const evidence = [{ id: "e1", quote: "אבג דהו", verified: true }];
    expect(publishCheck({ ...base, body: "״אבג דהו״.", evidence }).ready).toBe(true);
    expect(publishCheck({ ...base, body: "״אבג דהו״.\n\nועוד ״זחט יכל מנס״.", evidence }).ready).toBe(false);
  });
  it("blocks a citation mode when no quote checker is given", () => {
    const { recheckQuotes: _omit, ...noDeps } = base;
    expect(publishCheck({ ...noDeps, body: "טקסט.", evidence: [] }).ready).toBe(false);
  });
});

describe("review fixes: numeric facts bind to their unit and noun", () => {
  const repo = [{ ref: "yodem/x/README.md", text: "The suite has 40 tests." }];
  it("a source saying '40 tests' verifies neither '40 engineers' nor '40%'", () => {
    expect(checkDeveloperFacts("אני מוביל צוות של 40 מהנדסים.", [], repo).unverified.map((c) => c.value)).toEqual(["40"]);
    expect(checkDeveloperFacts("חסכתי 40% מהזמן.", [], repo).unverified.map((c) => c.value)).toEqual(["40%"]);
    expect(checkDeveloperFacts("זה מהיר פי 40.", [], repo).unverified.map((c) => c.value)).toEqual(["40"]);
  });
  it("still verifies the matching claim, in Hebrew or English", () => {
    expect(checkDeveloperFacts("יש 40 בדיקות.", [], repo).unverified).toEqual([]);
    expect(checkDeveloperFacts("The suite has 40 tests.", [], repo).unverified).toEqual([]);
  });
  it("a number with no noun to bind to stays unverified", () => {
    expect(checkDeveloperFacts("המספר הוא 40.", [], repo).unverified.map((c) => c.value)).toEqual(["40"]);
  });
  it("a source number binds to one noun, and not past punctuation", () => {
    const wrote = [{ ref: "r", text: "40 engineers wrote tests" }];
    expect(checkDeveloperFacts("יש 40 בדיקות.", [], wrote).unverified.map((c) => c.value)).toEqual(["40"]);
    const list = [{ ref: "r", text: "headcount 40, tests 12" }];
    expect(checkDeveloperFacts("יש 40 בדיקות.", [], list).unverified.map((c) => c.value)).toEqual(["40"]);
  });
  it("percent matches percent only", () => {
    const src = [{ ref: "r", text: "cut CI time by 40%" }];
    expect(checkDeveloperFacts("חסכתי 40% מהזמן.", [], src).unverified).toEqual([]);
    expect(checkDeveloperFacts("יש 40 בדיקות.", [], src).unverified.map((c) => c.value)).toEqual(["40"]);
  });
});
