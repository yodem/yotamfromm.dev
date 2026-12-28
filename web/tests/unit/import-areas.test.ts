// content/areas.json: the developer areas as editable content. Every story part names a known source; nothing
// private or invented slips in; academic-writer leads; everything is a draft.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

interface Part {
  text: string;
  sources: string[];
}
interface Project {
  slug: string;
  name: string;
  status: string;
  links: { kind: string; href: string }[];
  story: { problem: Part; built: Part; changed?: Part };
  flags: string[];
}
interface Area {
  slug: string;
  order: number;
  lead?: boolean;
  status: string;
  title: string;
  summary: string;
  projects: Project[];
}
const raw = fs.readFileSync(path.join(process.cwd(), "content", "areas.json"), "utf8");
const file = JSON.parse(raw) as { status: string; sources: Record<string, { kind: string; ref?: string; book?: string; page?: number }>; areas: Area[] };
const hebrew = /[א-ת]/;
const PUBLIC_REPOS = ["academic-writer", "agentic-label-engineering", "learn-toolkit", "maagarim-reader", "hebrew-book-producer"];

describe("areas.json", () => {
  it("is a draft, with 2-6 areas in order", () => {
    expect(file.status).toBe("draft");
    expect(file.areas.length).toBeGreaterThanOrEqual(2);
    expect(file.areas.length).toBeLessThanOrEqual(6);
    expect(file.areas.map((a) => a.order)).toEqual(file.areas.map((_, i) => i + 1));
  });

  it("academic-writer leads: first project of the first, lead area", () => {
    expect(file.areas[0].lead).toBe(true);
    expect(file.areas.filter((a) => a.lead)).toHaveLength(1);
    expect(file.areas[0].projects[0].slug).toBe("academic-writer");
  });

  it("each area has 1-2 projects told as stories, every part with a known source", () => {
    for (const a of file.areas) {
      expect(a.status, a.slug).toBe("draft");
      expect(a.title, a.slug).toMatch(hebrew);
      expect(a.summary, a.slug).toMatch(hebrew);
      expect(a.projects.length, a.slug).toBeGreaterThanOrEqual(1);
      expect(a.projects.length, a.slug).toBeLessThanOrEqual(2);
      for (const p of a.projects) {
        expect(p.status, p.slug).toBe("draft");
        const parts = [p.story.problem, p.story.built, p.story.changed].filter((x): x is Part => !!x);
        expect(p.story.problem && p.story.built, p.slug).toBeTruthy();
        if (!p.story.changed) expect(p.flags.some((f) => f.startsWith("changed-missing")), p.slug).toBe(true);
        for (const part of parts) {
          expect(part.text, p.slug).toMatch(hebrew);
          expect(part.sources.length, p.slug).toBeGreaterThan(0);
          for (const s of part.sources) expect(file.sources[s], `${p.slug}: ${s}`).toBeDefined();
        }
      }
    }
  });

  it("trove sources name a personal book and a page; github sources are github.com URLs", () => {
    const books = ["cmv2pmm3d0kyb0jl95737rxlv", "cmv2pma4n0kqi0jl9opqfqys7", "cmv3g7g8o0q2e0jl9l1uv0ite", "cmv2pkm0r0ki20jl9ww8w7gfl"];
    for (const [id, s] of Object.entries(file.sources)) {
      if (s.kind === "trove") {
        expect(books, id).toContain(s.book);
        expect(s.page, id).toBeGreaterThan(0);
      }
      if (s.kind === "github") expect(s.ref, id).toMatch(/^https:\/\/github\.com\/yodem(\/|$)/);
    }
  });

  it("links only to public repos and the public guide site", () => {
    for (const a of file.areas)
      for (const p of a.projects)
        for (const l of p.links) {
          const repo = l.href.match(/^https:\/\/github\.com\/yodem\/([\w.-]+)$/)?.[1];
          const site = /^https:\/\/yodem\.github\.io\/[\w.-]+\/$/.test(l.href);
          expect(site || (repo !== undefined && PUBLIC_REPOS.includes(repo)), l.href).toBe(true);
        }
  });

  it("contains no private details: IPs, e-mail addresses, home paths, keys, the word phil", () => {
    expect(raw).not.toMatch(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/);
    expect(raw).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    expect(raw).not.toMatch(/\/Users\/|\/home\/|~\//);
    expect(raw).not.toMatch(/api[_-]?key|token\b|sk-[a-z0-9]/i);
    expect(raw).not.toMatch(/\bphil\b/i);
  });

  it("has no hire-me or services copy", () => {
    expect(raw).not.toMatch(/שכרו אותי|השירותים שלי|הצעת מחיר|hire me/i);
  });
});
