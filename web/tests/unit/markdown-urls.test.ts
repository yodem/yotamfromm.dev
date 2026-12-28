import { describe, expect, it } from "vitest";
import { renderMarkdown } from "../../src/lib/markdown";
import { parsePaper } from "../../src/lib/paper";

// Every rendered href / src, whatever the quoting, so a test cannot pass by matching only one spelling.
const urls = (html: string): string[] =>
  [...html.matchAll(/\s(?:href|src)=("([^"]*)"|'([^']*)'|([^\s>]+))/gi)].map((m) => m[2] ?? m[3] ?? m[4] ?? "");
const executable = (u: string) => /^[\s\u0000-\u001f]*(javascript|data|vbscript):/i.test(u.replace(/[\t\n\r]/g, ""));

const hostile = [
  "[x](javascript:alert(1))",
  "[x](JaVaScRiPt:alert(1))",
  "[x](  javascript:alert(1))",
  "[x](data:text/html,<script>alert(1)</script>)",
  "![i](javascript:alert(1))",
  "![i](data:image/svg+xml,<svg onload=alert(1)>)",
  "[x](java&#x73;cript:alert(1))",
  "[x](vbscript:msgbox(1))",
  "[x][r]\n\n[r]: javascript:alert(1)",
  "<javascript:alert(1)>",
  "[x](file:///etc/passwd)",
];

const viaRender = (md: string) => renderMarkdown(md);
const viaPaper = async (md: string) => {
  const p = await parsePaper(`## One\n\n${md}\n`, "Note");
  return p.sections[0].blocks.map((b) => b.html + b.notes.map((n) => n.html).join("")).join("");
};
const viaPaperNote = async (md: string) => {
  const p = await parsePaper(`## One\n\nText.[^a]\n\n[^a]: See ${md}\n`, "Note");
  return p.sections[0].blocks.map((b) => b.html + b.notes.map((n) => n.html).join("")).join("");
};

for (const [name, render] of [["renderMarkdown", viaRender], ["parsePaper", viaPaper], ["parsePaper footnote body", viaPaperNote]] as const) {
  describe(`${name}: URL allowlist`, () => {
    for (const md of hostile) {
      it(`leaves no executable or non-allowlisted href/src for ${JSON.stringify(md)}`, async () => {
        const html = await render(md);
        for (const u of urls(html)) {
          expect(executable(u), `${u} in ${html}`).toBe(false);
          expect(u, html).not.toMatch(/^\s*(javascript|data|vbscript|file):/i);
        }
      });
    }

    it("keeps the link text of a refused link", async () => {
      expect(await render("[click me](javascript:alert(1))")).toContain("click me");
    });

    it("keeps http, https, mailto, relative, fragment and protocol-relative URLs unchanged", async () => {
      const html = await render(
        "[a](http://example.com/a?b=1) [b](https://example.com/) [c](mailto:me@example.com) [d](/en/dev/) [e](../x/) [f](#frag) [g](page.html) ![h](/uploads/p.png) ![i](https://example.com/i.png)",
      );
      for (const u of ["http://example.com/a?b=1", "https://example.com/", "mailto:me@example.com", "/en/dev/", "../x/", "#frag", "page.html", "/uploads/p.png", "https://example.com/i.png"]) {
        expect(urls(html), u).toContain(u);
      }
    });
  });
}

describe("existing structure is unchanged", () => {
  it("renderMarkdown keeps footnote classes, ids and links", async () => {
    const html = await renderMarkdown("Hi.[^1]\n\n[^1]: Note.");
    expect(html).toContain('class="sr-only"');
    expect(html).toContain('id="user-content-fn-1"');
    expect(html).toContain('href="#user-content-fn-1"');
    expect(html).toContain("data-footnote-ref");
    expect(html).toContain("data-footnotes");
  });

  it("parsePaper keeps the side-note reference markup", async () => {
    const p = await parsePaper("## A\n\nText.[^a]\n\n[^a]: Note.", "Note");
    expect(p.sections[0].blocks[0].html).toContain('<sup class="note-ref"><a href="#note-1" id="ref-1" aria-label="Note 1">1</a></sup>');
  });
});
