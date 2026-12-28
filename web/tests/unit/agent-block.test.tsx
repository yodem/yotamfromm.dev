// r10 F306: the "לשימוש עם הסוכן שלך" rows and the Open-in links; F302: the clipboard fallback.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import AgentRows, { askUrl } from "../../src/components/export/AgentRows";
import { copyText } from "../../src/lib/agents/clipboard";
import { agentActionsLabels } from "../../src/lib/agents/copy";
import { siteUrl } from "../../src/lib/site";

const rows = (pathname: string) => renderToStaticMarkup(<AgentRows pathname={pathname} siteUrl={siteUrl()} labels={agentActionsLabels()} />);

describe("AgentRows (inside the export panel)", () => {
  const html = rows("/developer/blog/x/");
  it("lists the five rows in order", () => {
    const L = agentActionsLabels();
    const order = [L.copyPage, L.viewMd, L.llms, L.openClaude, L.openChatgpt].map((t) => html.indexOf(t));
    expect(order.every((i) => i > -1)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
  it("puts the absolute .md URL, URL-encoded, in the Claude and ChatGPT prompts; new tab, noopener", () => {
    const prompt = agentActionsLabels().prompt.replace("{url}", `${siteUrl()}/developer/blog/x.md`);
    expect(askUrl("claude", prompt)).toMatch(/^https:\/\/claude\.ai\/new\?q=/);
    expect(html).toContain(`https://claude.ai/new?q=${encodeURIComponent(prompt)}`);
    expect(html).toContain(`https://chatgpt.com/?q=${encodeURIComponent(prompt)}`);
    expect(html).toContain(encodeURIComponent(`${siteUrl()}/developer/blog/x.md`));
    expect(html.match(/target="_blank" rel="noopener"/g)?.length).toBeGreaterThanOrEqual(4);
  });
  it("offers Word only on a philosopher page", () => {
    expect(html).not.toContain("/api/export/docx/");
    expect(rows("/philosopher/articles/x/")).toContain("/api/export/docx/");
  });
});

describe("copyText", () => {
  it("falls back to a hidden textarea and execCommand when navigator.clipboard is missing", async () => {
    const calls: string[] = [];
    const ta = { value: "", setAttribute() {}, style: {} as Record<string, string>, focus() {}, select() {}, setSelectionRange() {}, remove() { calls.push("removed"); } };
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("document", {
      activeElement: null,
      body: { appendChild: () => calls.push("appended") },
      createElement: () => ta,
      execCommand: (c: string) => (calls.push(c), true),
    });
    expect(await copyText("hello")).toBe(true);
    expect(ta.value).toBe("hello");
    expect(calls).toEqual(["appended", "copy", "removed"]);
    vi.unstubAllGlobals();
  });
  it("falls back when writeText rejects, and is false only when both fail", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: () => Promise.reject(new Error("denied")) } });
    vi.stubGlobal("document", {
      activeElement: null,
      body: { appendChild() {} },
      createElement: () => ({ setAttribute() {}, style: {}, focus() {}, select() {}, setSelectionRange() {}, remove() {} }),
      execCommand: () => false,
    });
    expect(await copyText("x")).toBe(false);
    vi.unstubAllGlobals();
  });
});
