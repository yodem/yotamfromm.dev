// r10 H8 (R-SS-28): the components of "How I work", written from his Trove pages. Data shape, the leak check over every
// component file, the site's safety patterns, and the loader's drop-what-is-broken behaviour.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import * as gen from "../../scripts/how-i-work/generate.mjs";
import { componentCount, loadHowComponents, nextComponent, parseComponent } from "@/components/developer/how-i-work/components";

/* eslint-disable @typescript-eslint/no-explicit-any */
const { findPrivate } = gen as any;
const FOLDER = path.join(process.cwd(), "content", "how-i-work", "components");
const files = fs.readdirSync(FOLDER).filter((n) => n.endsWith(".json"));
const patterns = fs
  .readFileSync(path.join(process.cwd(), "scripts", "safety-patterns.txt"), "utf8")
  .split("\n")
  .filter((l) => l.trim() && !l.startsWith("#"))
  .map((l) => new RegExp(l, "i"));

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});
const tmp = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "hiwc-"));
  dirs.push(d);
  return d;
};

describe("the committed component files", () => {
  const all = loadHowComponents();
  it("every file parses, the slugs are unique and match the file names, and they are in order", () => {
    expect(all.length).toBe(files.length);
    expect(all.map((c) => c.slug).sort()).toEqual(files.map((n) => n.replace(/\.json$/, "")).sort());
    expect(all.length).toBeGreaterThanOrEqual(5);
    const orders = all.map((c) => c.order);
    expect([...orders].sort((a, b) => a - b)).toEqual(orders);
  });

  it("each practices component has 3-6 practices, each with a why, and names its Trove source", () => {
    for (const c of all.filter((x) => x.kind === "practices")) {
      expect(c.practices.length, c.slug).toBeGreaterThanOrEqual(3);
      expect(c.practices.length, c.slug).toBeLessThanOrEqual(6);
      expect(new Set(c.practices.map((p) => p.id)).size, c.slug).toBe(c.practices.length);
      for (const p of c.practices) expect(p.why.length, `${c.slug}/${p.id}`).toBeGreaterThan(30);
      expect(c.source, c.slug).not.toBeNull();
      // harness also cites a journal page that the 2026-12 repack split, so it keeps the archived book
      expect(c.source!.book, c.slug).toBe(c.slug === "harness" ? "cmv2pma4n0kqi0jl9opqfqys7" : "cmxso6aem2d6f0lmz36xdq8w7");
      expect(c.source!.pages.length).toBeGreaterThan(0);
      expect(c.title, c.slug).not.toMatch(/[֐-׿]/);
    }
  });

  it("no component file leaks a host path, address or e-mail, or matches a safety pattern", () => {
    for (const n of files) {
      const raw = fs.readFileSync(path.join(FOLDER, n), "utf8");
      expect(findPrivate(raw), n).toEqual([]);
      for (const re of patterns) expect(re.test(raw), `${n} matches ${re}`).toBe(false);
    }
  });

  it("Inventory, Machines and Platform are left out (private tool names and hardware only)", () => {
    const slugs = all.map((c) => c.slug);
    for (const s of ["inventory", "machines", "platform"]) expect(slugs).not.toContain(s);
  });

  it("the tools component counts the generated tools; next-component walks the order", () => {
    const tools = all.find((c) => c.kind === "tools");
    expect(tools).toBeDefined();
    expect(componentCount(tools!)).toBeGreaterThanOrEqual(10);
    expect(nextComponent(all, all[0].slug)?.slug).toBe(all[1].slug);
    expect(nextComponent(all, all[all.length - 1].slug)).toBeNull();
    expect(nextComponent(all, "nope")).toBeNull();
  });
});

describe("the optional Markdown body", () => {
  const base = { slug: "a-b", order: 1, title: "T", summary: "S", source: null };
  const folder = (extra: Record<string, unknown>, body?: string) => {
    const d = tmp();
    const f = path.join(d, "how-i-work", "components");
    fs.mkdirSync(f, { recursive: true });
    fs.writeFileSync(path.join(f, "a-b.json"), JSON.stringify({ ...base, ...extra }));
    if (body !== undefined) fs.writeFileSync(path.join(d, "how-i-work", "a-b.md"), body);
    return d;
  };
  it("a body alone makes a page", () => {
    const c = loadHowComponents(folder({ practices: [] }, "# Hi\n\nText."));
    expect(c.map((x) => x.slug)).toEqual(["a-b"]);
    expect(c[0].body).toContain("Text.");
    expect(parseComponent({ ...base, practices: [] }, "x")).not.toBeNull();
  });
  it("a missing body keeps the old behaviour: practices make the page, none make no page", () => {
    const withPractices = loadHowComponents(folder({ practices: [{ id: "p", title: "t", why: "w" }] }));
    expect(withPractices[0].body).toBeNull();
    expect(withPractices[0].practices).toHaveLength(1);
    expect(loadHowComponents(folder({ practices: [] }))).toEqual([]);
    expect(loadHowComponents(folder({ practices: [] }, "   \n"))).toEqual([]);
  });
  it("a body and practices both stay", () => {
    const c = loadHowComponents(folder({ practices: [{ id: "p", title: "t", why: "w" }] }, "Body"))[0];
    expect(c.body).toBe("Body");
    expect(c.practices).toHaveLength(1);
  });
  it("the tools component still lists the generated tools", () => {
    const tools = loadHowComponents().find((c) => c.kind === "tools");
    expect(tools).toBeDefined();
    expect(componentCount(tools!)).toBeGreaterThanOrEqual(10);
  });
  it("working-modes has its body", () => {
    expect(loadHowComponents().find((c) => c.slug === "working-modes")?.body).toContain("```prompt");
  });
});

describe("the loader", () => {
  const good = { slug: "a-b", order: 1, title: "כותרת", summary: "שורה", practices: [{ id: "p", title: "שיטה", why: "כי", examples: ["x", 3] }], source: { book: "b", bookTitle: "ספר", pages: [{ page: 2, title: "t" }, { page: "x" }] } };

  it("parseComponent keeps good fields and drops malformed ones", () => {
    const c = parseComponent(good)!;
    expect(c.practices[0].examples).toEqual(["x"]);
    expect(c.source!.pages).toEqual([{ page: 2, title: "t" }]);
    expect(parseComponent({ ...good, slug: "Bad Slug" })).toBeNull();
    expect(parseComponent({ ...good, practices: [{ id: 1 }] })).toBeNull(); // nothing to say: not a page
    expect(parseComponent({ ...good, order: "1" })).toBeNull();
    expect(parseComponent(null)).toBeNull();
  });

  it("a missing folder, a broken file and a duplicate slug are tolerated", () => {
    expect(loadHowComponents(tmp())).toEqual([]);
    const d = tmp();
    const f = path.join(d, "how-i-work", "components");
    fs.mkdirSync(f, { recursive: true });
    fs.writeFileSync(path.join(f, "a.json"), JSON.stringify(good));
    fs.writeFileSync(path.join(f, "b.json"), "{ not json");
    fs.writeFileSync(path.join(f, "c.json"), JSON.stringify({ ...good, order: 0 }));
    expect(loadHowComponents(d).map((c) => c.slug)).toEqual(["a-b"]);
  });
});
