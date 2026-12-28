// r6 Verify: every string in messages/he.json is valid ICU and formats with sample values, so a malformed template
// (moved in from a builder's copy.ts) or a missing key fails here instead of in a page render. Also: the copy
// modules that now read he.json keep their shapes (spot checks).
import { describe, expect, it } from "vitest";
import messages from "../../messages/he.json";
import { heT } from "../../src/i18n/he";
import { partOf, partsCount } from "../../src/components/together/copy";
import { chapterTime, piecesCount } from "../../src/components/philosopher/copy";
import { CMS_COPY } from "../../src/lib/cms/copy";
import { EDITOR_COPY, MEDIA_COPY } from "../../src/lib/cms/editor/copy";
import { EXPORT_COPY } from "../../src/lib/agents/copy";

type Tree = { [k: string]: string | Tree | string[] };
function leaves(o: Tree, p = ""): [string, string][] {
  return Object.entries(o).flatMap(([k, v]) =>
    typeof v === "string" ? [[`${p}${k}`, v] as [string, string]] : Array.isArray(v) ? [] : leaves(v, `${p}${k}.`),
  );
}

describe("messages/he.json", () => {
  const all = leaves(messages as unknown as Tree);
  it("has the r6 namespaces moved in from the builders' copy.ts files", () => {
    for (const ns of ["guide", "cv", "agents", "export", "developer.ui", "together.ui", "philosopher.ui", "admin.cms", "admin.cms.editor", "admin.cms.media", "admin.ai", "admin.agents"]) {
      expect(all.some(([k]) => k.startsWith(`${ns}.`)), ns).toBe(true);
    }
  });
  it("every string formats as ICU with sample values", () => {
    const bad: string[] = [];
    for (const [key, value] of all) {
      const names = [...value.matchAll(/\{\s*([A-Za-z_]\w*)/g)].map((m) => m[1]);
      const values = Object.fromEntries(names.map((n) => [n, 2]));
      const dot = key.lastIndexOf(".");
      try {
        const out = heT(key.slice(0, dot))(key.slice(dot + 1), values);
        if (typeof out !== "string" || out.includes("{")) bad.push(`${key}: ${out}`);
      } catch (e) {
        bad.push(`${key}: ${(e as Error).message}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe("copy modules read he.json", () => {
  it("plurals and templates", () => {
    expect(partOf(2)).toBe("2");
    expect(partsCount(1)).toBe("חלק אחד");
    expect(partsCount(3)).toBe("3 חלקים");
    expect(chapterTime(1)).toBe("דקה");
    expect(chapterTime(4)).toBe("4 דק׳");
    expect(piecesCount(2)).toBe("2 פריטים");
    expect(CMS_COPY.list.total(1)).toBe("פוסט אחד");
    expect(CMS_COPY.list.shown(3, 9)).toBe("מוצגים 3 מתוך 9");
    expect(CMS_COPY.list.selected).toContain("{n}");
    expect(EDITOR_COPY.errorSummary(1)).toBe("שדה אחד צריך תיקון:");
    expect(EDITOR_COPY.errorSummary(3)).toBe("3 שדות צריכים תיקון:");
    expect(EDITOR_COPY.md.words(1200)).toBe(`${(1200).toLocaleString("he-IL")} מילים`);
    expect(EDITOR_COPY.saved(true)).toContain("מפורסם");
    expect(MEDIA_COPY.count(1)).toBe("תמונה אחת");
    expect(EXPORT_COPY.agentLine("https://x/a.md", "כותרת")).toBe("Read https://x/a.md (Yotam Fromm, כותרת)");
  });
});
