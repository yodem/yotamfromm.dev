// /content revise: learn from Yotam's rewrites. Deterministic part: pair the pipeline's draft with his edited
// version paragraph by paragraph and list what he rewrote, deleted or added. The command turns these records
// into proposed voice rules; he approves each before the book-writer agent files it in his voice book in Trove.

export type ParagraphChange =
  | { kind: "rewritten"; before: string; after: string }
  | { kind: "deleted"; before: string }
  | { kind: "added"; after: string };

const paras = (md: string): string[] =>
  md
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

/** Paragraph diff by longest common subsequence; an unmatched before/after pair in place is a rewrite. */
export function diffParagraphs(before: string, after: string): ParagraphChange[] {
  const a = paras(before);
  const b = paras(after);
  const lcs: number[][] = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
  const out: ParagraphChange[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      i++;
      j++;
    } else if (i < a.length && j < b.length && lcs[i + 1][j + 1] === lcs[i][j]) {
      out.push({ kind: "rewritten", before: a[i++], after: b[j++] });
    } else if (j < b.length && (i >= a.length || lcs[i][j + 1] >= lcs[i + 1][j])) {
      out.push({ kind: "added", after: b[j++] });
    } else {
      out.push({ kind: "deleted", before: a[i++] });
    }
  }
  return out;
}
