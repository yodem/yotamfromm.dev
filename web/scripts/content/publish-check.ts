// /content publish-check: the last gate before Yotam looks at a draft in the admin panel. It reports blockers
// and NEVER changes the item: publishing happens only by his click. Developer items need the fact check,
// philosopher items the citation evidence, together items both.
// Quotes are rechecked against the CURRENT body on every run: the saved quote results only say which evidence
// verified, not that the draft still quotes only that evidence (a quote added after cite-check, or a draft with
// evidence [], must not pass). The matcher is cite-pass's paragraphVerdicts, injected by the caller because
// Node type stripping cannot resolve sibling imports at runtime (see cite-pass.ts).

export const NEEDS_REVIEW_MARK = "[NEEDS REVIEW]";

export interface PublishCheckInput {
  item: { status?: string; mode?: string; source?: { kind?: string; ref?: string } };
  body: string;
  thesis?: { ok: boolean };
  /** Results of quote-check verify, as written to quote-results.json (undefined: not run). */
  evidence?: Array<{ id: string; verified: boolean; quote?: string; citation?: string }>;
  /**
   * Recheck of the body's quotes against the verified evidence: cite-pass's paragraphVerdicts bound to the
   * quote-check extractor and normaliser. Required for philosopher and together items; without it they block.
   */
  recheckQuotes?: (body: string, evidence: Array<{ quote: string; verified: boolean; citation?: string }>) => Array<{ failingQuotes: string[] }>;
  /** Result of fact-check (undefined: not run). */
  facts?: { unverified: unknown[] };
  /**
   * The draft's own page in a browser (playwright.layout.config.ts): fits a 375px and a 1280px screen, no serious axe
   * violations. The Markdown gates cannot see a long code line or an embed breaking the page (2026-11-06).
   * undefined: not run, which blocks.
   */
  layout?: { ok: boolean; detail?: string };
  /**
   * Links in the body to site items that are not published (they 404 for readers). Never link to an unpublished
   * item (Yotam, 2026-11-27). undefined: not checked, which blocks.
   */
  unpublishedLinks?: string[];
}

export function publishCheck(input: PublishCheckInput): { ready: boolean; blockers: string[] } {
  const b: string[] = [];
  const { item, body } = input;
  if (item.status !== "draft") b.push(`status is "${item.status}"; the pipeline only hands over drafts`);
  if (!item.source?.kind || !item.source.ref) b.push("source note missing (source.kind and source.ref)");
  if (body.includes(NEEDS_REVIEW_MARK)) b.push(`${NEEDS_REVIEW_MARK} paragraphs remain`);
  if (!input.thesis?.ok) b.push("thesis is not in the draft verbatim (or was never captured from Yotam)");
  const mode = item.mode;
  const needsCitations = mode === "philosopher" || mode === "together";
  const needsFacts = mode === "developer" || mode === "together";
  if (needsCitations) {
    if (!input.evidence) b.push("citation check has not run");
    else {
      const bad = input.evidence.filter((e) => !e.verified).map((e) => e.id);
      if (bad.length) b.push(`unverified quotes: ${bad.join(", ")}`);
      if (!input.recheckQuotes) b.push("quotes in the current body were not rechecked against the evidence");
      else {
        const usable = input.evidence
          .filter((e): e is typeof e & { quote: string } => typeof e.quote === "string")
          .map((e) => ({ quote: e.quote, verified: e.verified, citation: e.citation }));
        const failing = input.recheckQuotes(body, usable).flatMap((v) => v.failingQuotes);
        if (failing.length) b.push(`quotes in the body with no verified evidence: ${failing.map((q) => `"${q}"`).join(", ")}`);
      }
    }
  }
  if (needsFacts) {
    if (!input.facts) b.push("fact check has not run");
    else if (input.facts.unverified.length) b.push(`${input.facts.unverified.length} unverified number(s) in the draft`);
  }
  if (!input.unpublishedLinks) b.push("links to other site items were not checked");
  else if (input.unpublishedLinks.length) b.push(`links to unpublished items: ${input.unpublishedLinks.join(", ")}`);
  if (!input.layout) b.push("layout check has not run (the draft's page at 375px and 1280px)");
  else if (!input.layout.ok) b.push(`layout check failed: ${input.layout.detail || "see the Playwright output"}`);
  return { ready: b.length === 0, blockers: b };
}
