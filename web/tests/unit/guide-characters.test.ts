// r8 G6/T3 (F250, F283; R-VI-15, R-SS-19, R-TE-17): the avatar of every mode comes from ONE mapping config
// (src/components/guide/characters.ts). The guide renders the mapped pose per mode, the hint follows the page's path,
// and no other source file chooses an image by mode.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CHARACTER } from "../../src/components/guide/character-manifest";
import { CHARACTER_BY_MODE, figurePose, guideModeOfPath, hintPose } from "../../src/components/guide/characters";
import { HintNote, ModeFigure } from "../../src/components/guide/Guide";
import { GUIDE_COPY } from "../../src/components/guide/copy";

const MODES = ["developer", "philosopher", "together"] as const;

describe("the mode -> character mapping", () => {
  it("developer = dark, philosopher = cream, together = both (figure) and the split one (hint)", () => {
    expect(CHARACTER_BY_MODE).toEqual({
      developer: { figure: "developer", hint: "hint-developer" },
      philosopher: { figure: "philosopher", hint: "hint-philosopher" },
      together: { figure: "together", hint: "hint-together" },
    });
  });
  it("every mapped pose exists in the manifest", () => {
    for (const m of MODES) {
      expect(CHARACTER[figurePose(m)]).not.toBeNull();
      expect(CHARACTER[hintPose(m)]).not.toBeNull();
    }
  });
  it("a path resolves to its mode; pages of no mode (home level, about, contact) show the together character", () => {
    expect(guideModeOfPath("/developer/projects/x/")).toBe("developer");
    expect(guideModeOfPath("/philosopher/blog/")).toBe("philosopher");
    expect(guideModeOfPath("/together/series?a=1")).toBe("together");
    for (const p of ["/", "/about/", "/contact/", "/privacy/", "/tags/x/", "", null, undefined]) expect(guideModeOfPath(p)).toBe("together");
  });
});

describe("the guide renders the mapped pose", () => {
  for (const mode of MODES) {
    it(`${mode}: the figure and the hint show their mapped poses`, () => {
      const fig = renderToStaticMarkup(createElement(ModeFigure, { mode }));
      expect(fig).toContain(`src="${CHARACTER[figurePose(mode)]!.src}"`);
      const hint = renderToStaticMarkup(
        createElement(HintNote, {
          id: "t",
          pose: hintPose(mode),
          text: "x",
          labels: { noteLabel: GUIDE_COPY.noteLabel, close: GUIDE_COPY.close },
          onClose: () => {},
          onKeyDown: () => {},
        }),
      );
      expect(hint).toContain(`data-guide-pose="${hintPose(mode)}"`);
      expect(hint).toContain(`src="${CHARACTER[hintPose(mode)]!.src}"`);
    });
  }
  it("the three modes show three different figures and three different hint portraits", () => {
    expect(new Set(MODES.map((m) => CHARACTER[figurePose(m)]!.src)).size).toBe(3);
    expect(new Set(MODES.map((m) => CHARACTER[hintPose(m)]!.src)).size).toBe(3);
  });
});

describe("no mode -> image conditional outside the mapping file", () => {
  const SRC = path.join(process.cwd(), "src");
  const files: string[] = [];
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const full = path.join(d, f);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(tsx?|css)$/.test(f)) files.push(full);
    }
  };
  walk(SRC);
  // data.ts (admin) only lists the pose files on disk for the AI page; it chooses nothing by mode
  const allowed = new Set(["characters.ts", "character-manifest.ts", "data.ts"]);
  it("only characters.ts names a pose together with a mode; nothing else references a pose file by name", () => {
    const offenders = files
      .filter((f) => !allowed.has(path.basename(f)))
      .filter((f) => /media\/character\/|CHARACTER\[\s*["'`]|CHARACTER\.(developer|philosopher|together|hint)/.test(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
  });
  it("no component picks a pose by comparing a mode", () => {
    const offenders = files
      .filter((f) => /components\/(guide|home|about|cv|together|philosopher|developer)\//.test(f) && !allowed.has(path.basename(f)))
      .filter((f) => /mode\s*===?\s*["'`](developer|philosopher|together)["'`]\s*\?[^:]*(webp|pose|character)/i.test(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
  });
});
