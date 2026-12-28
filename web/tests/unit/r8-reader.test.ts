// r8 P1-P4 (philosopher posts and articles): the reading order, the next reading in the chapters column, the cover
// and the Sefaria linker's anchors. Source-level checks of the Reader's markup and the CSS the layout depends on;
// the measured layout (cover height, DOM positions) was checked in a browser and is the integrate stage's e2e job.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const web = path.resolve(__dirname, "../..");
const read = (p: string) => readFileSync(path.join(web, p), "utf8");
const reader = read("src/components/philosopher/Reader.tsx");
const readerCss = read("src/components/philosopher/reader.css");
const linkerCss = read("src/components/sefaria/linker.css");

describe("P1: the newsletter sits below the comments, full width", () => {
  const footer = reader.slice(reader.indexOf('<footer className="read-end">'), reader.indexOf("</footer>"));
  it("renders comments before the newsletter, in the end of reading, not in the aside", () => {
    expect(footer.indexOf("<CommentsSlot")).toBeGreaterThan(-1);
    expect(footer.indexOf("<CommentsSlot")).toBeLessThan(footer.indexOf("<SubscribeSlot"));
    const aside = reader.slice(reader.indexOf('<div className="read-aside">'), reader.indexOf("</footer>"));
    expect(aside.slice(0, aside.indexOf('<footer'))).not.toContain("SubscribeSlot");
  });
  it("makes the end of reading one column and puts the newsletter in it", () => {
    expect(readerCss).toMatch(/\.read-ph \.read-end \{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
    expect(readerCss).toMatch(/\.read-ph \.read-end > \.slot-subscribe:not\(:only-child\)[^{]*\{[^}]*grid-column:\s*1/);
  });
});

describe("P2: the next reading is in the chapters column", () => {
  it("renders the chapter list and the next reading inside one .ph-contents-col", () => {
    const col = reader.slice(reader.indexOf('<div className="ph-contents-col">'));
    const inside = col.slice(0, col.indexOf("</div>"));
    expect(inside).toContain("<ChapterNav");
    expect(inside).toContain("{nextList}");
    expect(inside.indexOf("<ChapterNav")).toBeLessThan(inside.indexOf("{nextList}"));
  });
  it("no longer moves the chaptered piece's next reading to the end of reading", () => {
    const footer = reader.slice(reader.indexOf('<footer className="read-end">'), reader.indexOf("</footer>"));
    expect(footer).not.toMatch(/nextSection|nextList|nextCards/);
  });
  it("is sticky with the chapters on desktop", () => {
    expect(readerCss).toMatch(/\.read-ph \.ph-contents-col \{[^}]*position:\s*sticky/);
  });
});

describe("P3: the cover on wide screens (option B: cover | text, two equal columns)", () => {
  const css = read("src/styles/reading.css");
  const opener = css.slice(css.indexOf("The opener (article cover, option B)"));
  const wide = opener.slice(opener.indexOf("@media (min-width: 64rem)"));
  it("keeps its 16:9 and fills its column, uncapped", () => {
    expect(wide).toMatch(/\.read-opener \.read-cover \.image-slot \{[^}]*aspect-ratio:\s*var\(--image-ratio\)/);
    expect(wide).toMatch(/\.read-opener \.read-cover \.image-slot \{[^}]*max-block-size:\s*none/);
  });
  it("is two equal columns, vertically centred, from 64rem only; phones stack", () => {
    expect(wide).toMatch(/grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
    expect(wide).toMatch(/align-items:\s*center/);
    expect(opener.indexOf("@media (min-width: 64rem)")).toBeGreaterThan(opener.indexOf(".read-opener {"));
  });
  it("reader.css no longer sizes the cover itself", () => {
    expect(readerCss).not.toMatch(/0\.5625 \* 16 \/ 9/);
  });
});

describe("P4: the Sefaria Linker's anchors are visible", () => {
  const anchor = linkerCss.slice(linkerCss.indexOf("a.sefaria-ref {"), linkerCss.indexOf("}", linkerCss.indexOf("a.sefaria-ref {")));
  it("wins over the inline all:unset the script writes (!important) and underlines in the accent colour", () => {
    expect(anchor).toMatch(/color:\s*var\(--accent\)\s*!important/);
    expect(anchor).toMatch(/text-decoration-line:\s*underline\s*!important/);
    expect(anchor).toMatch(/text-decoration-style:\s*dotted\s*!important/);
  });
  it("has a focus ring", () => {
    expect(linkerCss).toMatch(/a\.sefaria-ref:focus-visible \{[^}]*outline:/);
  });
  it("repaints the popup from the scene's tokens, for dark mode", () => {
    expect(linkerCss).toMatch(/html #sefaria-popup \{[^}]*background-color:\s*var\(--raised\)[^}]*color:\s*var\(--text\)/);
  });
  it("is loaded by the linker component", () => {
    expect(read("src/components/sefaria/LinkerScript.tsx")).toContain('import "./linker.css"');
  });
});
