// Shapes a rendered developer body (lib/markdown.ts output) for the article-and-sidebar reading page (r12 B).
// Pure string work on the only shapes remark-rehype emits; the English renderer puts dir="auto" on every block, so
// every pattern below allows attributes on the tag.
// - Headings: the body's shallowest level becomes h2 (the page's h1 is the title), the next h3. Each gets a readable id
//   ("what-i-read-first") and sits in a wrapper with a sibling anchor link, so the heading's own name stays its text.
// - Code blocks: a <figure> with a bar that names the fence language ("bash" shows as Terminal, "prompt" as Prompt)
//   and an empty slot the CodeCopy client fills with the copy button. The code text itself is never changed (a diff's
//   lines are only wrapped in spans), so code.textContent is exactly the fenced text. A prompt's hard-wrapped lines
//   are joined for display (joinPromptLines); its original text is kept in a hidden <code class="dr-code-src">.
// - Tables: a focusable box that scrolls sideways on its own when a phone is too narrow.
// - Bold-led paragraphs ("**Red check**, before any run.") are marked as steps.

export interface DevHeading {
  id: string;
  text: string;
}
export interface DevChapter extends DevHeading {
  children: DevHeading[];
}
export interface DevBody {
  html: string;
  chapters: DevChapter[];
}

export const stripTags = (s: string) =>
  s
    .replace(/<sup>[\s\S]*?<\/sup>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;|\s+/g, " ")
    .trim();
const decode = (s: string) => s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const attr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const same = (a: string) => a.toLowerCase().replace(/["'“”*:.,\s]+/g, "");

function slugify(text: string): string {
  const s = decode(text)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  return s || "section";
}

/** The label a fenced block's bar shows, from its language. */
export function codeLabel(lang: string | undefined): { kind: "terminal" | "prompt" | "code"; label: string } {
  const l = (lang ?? "").toLowerCase();
  if (["bash", "sh", "shell", "zsh", "console", "shell-session"].includes(l)) return { kind: "terminal", label: "Terminal" };
  if (l === "prompt") return { kind: "prompt", label: "Prompt" };
  const NAMES: Record<string, string> = {
    python: "Python", py: "Python", diff: "Diff", json: "JSON", jsonl: "JSON Lines", yaml: "YAML", yml: "YAML", toml: "TOML",
    ts: "TypeScript", typescript: "TypeScript", tsx: "TSX", js: "JavaScript", javascript: "JavaScript", mjs: "JavaScript",
    md: "Markdown", markdown: "Markdown", html: "HTML", css: "CSS", sql: "SQL", text: "Text", txt: "Text", ini: "INI",
  };
  if (!l) return { kind: "code", label: "Code" };
  return { kind: "code", label: NAMES[l] ?? l.charAt(0).toUpperCase() + l.slice(1) };
}

const GLYPH: Record<"terminal" | "prompt" | "code", string> = {
  terminal: "M5 8l4 4-4 4M12 16h7",
  prompt: "M5 5h14v10H10l-5 4z",
  code: "M9 8l-4 4 4 4M15 8l4 4-4 4",
};
const glyph = (kind: "terminal" | "prompt" | "code") =>
  `<svg class="dr-code-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${GLYPH[kind]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** A line that keeps its own break in a prompt: a list item, a heading, a quote, a fence or table row, or an indented line. */
const KEEPS_BREAK = /^(?:\s|[-*+]\s|\d+[.)]\s|#|&gt;|>|```|~~~|\|)/;

/**
 * A prompt as it reads on screen: hard-wrapped lines inside a paragraph are joined, so the text reflows to the panel's
 * width. A single newline between two non-empty lines becomes a space, unless either line keeps its own break (a list
 * item, heading, quote, fence or table row, or an indented line, see KEEPS_BREAK); blank lines stay. The copy button
 * copies the original text, not this.
 */
export function joinPromptLines(text: string): string {
  const lines = text.split("\n");
  let out = lines[0] ?? "";
  for (let i = 1; i < lines.length; i++) {
    const prev = lines[i - 1];
    const line = lines[i];
    const join = prev.trim() !== "" && line.trim() !== "" && !KEEPS_BREAK.test(line) && !/^(?:#|```|~~~|\|)/.test(prev.trimStart());
    out += join ? ` ${line}` : `\n${line}`;
  }
  return out;
}

const ANCHOR_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function shapeDevBody(rendered: string, title = "", anchorLabel = "Link to this section"): DevBody {
  // footnotes stay where remark-gfm put them, at the end of the body
  let html = rendered;
  const HEADING = /<h([1-6])((?:\s[^>]*)?)>([\s\S]*?)<\/h\1>/g;
  html = html.replace(HEADING, (m, _l, _a, inner: string) => (stripTags(inner) ? m : ""));
  const first = /^\s*<h[1-6](?:\s[^>]*)?>([\s\S]*?)<\/h[1-6]>\s*/.exec(html);
  if (first && title && same(stripTags(first[1])) === same(title)) html = html.slice(first[0].length);

  const chapters: DevChapter[] = [];
  const levels = [...html.matchAll(HEADING)].map((m) => Number(m[1]));
  if (levels.length) {
    const top = Math.min(...levels);
    const used = new Set<string>();
    html = html.replace(HEADING, (_m, l: string, attrs: string, inner: string) => {
      const level = Math.min(6, Number(l) - top + 2);
      const text = stripTags(inner);
      let id = slugify(text);
      for (let n = 2; used.has(id); n++) id = `${slugify(text)}-${n}`;
      used.add(id);
      if (level === 2) chapters.push({ id, text: decode(text), children: [] });
      else if (level === 3 && chapters.length) chapters[chapters.length - 1].children.push({ id, text: decode(text) });
      const cleanAttrs = (attrs ?? "").replace(/\sid="[^"]*"/, "");
      return (
        `<div class="dr-h dr-h${level}"><h${level} id="${id}"${cleanAttrs}>${inner}</h${level}>` +
        `<a class="dr-anchor" href="#${id}" aria-label="${attr(`${anchorLabel}: ${decode(text)}`)}">${ANCHOR_ICON}</a></div>`
      );
    });
  }

  // code blocks
  html = html.replace(/<pre((?:\s[^>]*)?)><code(?: class="language-([^"\s]+)")?>([\s\S]*?)<\/code><\/pre>/g, (_m, preAttrs: string, lang: string | undefined, code: string) => {
    const { kind, label } = codeLabel(lang);
    let inner = code;
    if ((lang ?? "").toLowerCase() === "diff") {
      inner = code
        .split("\n")
        .map((line) => {
          const cls = /^@@/.test(line) ? "dr-diff-hunk" : /^\+(?!\+\+)/.test(line) ? "dr-diff-add" : /^-(?!--)/.test(line) ? "dr-diff-del" : "";
          return cls ? `<span class="${cls}">${line}</span>` : line;
        })
        .join("\n");
    }
    // a prompt reflows on screen; its original text rides along, hidden, for the copy button (CodeCopy reads it)
    let source = "";
    if (kind === "prompt") {
      const joined = joinPromptLines(code);
      if (joined !== code) {
        source = `<code class="dr-code-src" hidden>${code}</code>`;
        inner = joined;
      }
    }
    const langAttr = lang ? ` class="language-${lang}"` : "";
    return (
      `<figure class="dr-code" data-kind="${kind}">` +
      `<figcaption class="dr-code-bar"><span class="dr-code-label">${glyph(kind)}${label}</span>` +
      `<span class="dr-code-actions" data-copy-slot="${attr(label)}"></span></figcaption>` +
      `<pre${preAttrs}><code${langAttr}>${inner}</code></pre>${source}</figure>`
    );
  });

  // tables: their own sideways scroll box
  html = html.replace(/<table((?:\s[^>]*)?)>/g, '<div class="dr-table" tabindex="0"><table$1>').replace(/<\/table>/g, "</table></div>");

  // a paragraph that opens with bold text is a step
  html = html.replace(/<p((?:\s[^>]*)?)><strong>/g, '<p class="dr-lead"$1><strong>');

  return { html, chapters };
}
