// r8 G3: the "לסוכנים" menu (AgentActions) and the proxy rewrite of "<page>.txt".
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import proxy from "../../src/proxy";
import AgentActions from "../../src/components/export/AgentActions";
import AgentActionsServer from "../../src/components/export/AgentActionsServer";
import { agentActionsLabels } from "../../src/lib/agents/copy";

describe("AgentActions", () => {
  const html = (pathname: string) => renderToStaticMarkup(<AgentActionsServer pathname={pathname} />);

  it("offers copy page, the .md twin, llms.txt and the two Open-in links; Word only on a philosopher page", () => {
    const plain = html("/developer/projects/anki/");
    expect(plain).toContain('href="/developer/projects/anki.md"');
    expect(plain).toContain('href="/llms.txt"');
    expect(plain).toContain(agentActionsLabels().copyPage);
    expect(plain).toContain(agentActionsLabels().title);
    expect(plain).toContain("https://claude.ai/new?q=");
    expect(plain).toContain("https://chatgpt.com/?q=");
    expect(plain).not.toContain("/api/export/docx/");
    const phil = html("/philosopher/articles/x/");
    expect(phil).toContain('href="/api/export/docx/?path=%2Fphilosopher%2Farticles%2Fx%2F"');
    expect(phil).toContain('href="/philosopher/articles/x.md"');
  });

  it("is a disclosure: a button that controls a hidden region with a label", () => {
    const m = html("/about/");
    expect(m).toMatch(/<button[^>]*aria-expanded="false"[^>]*aria-controls="[^"]+"/);
    expect(m).toMatch(/role="region"[^>]*hidden=""/);
    expect(m).toContain(`>${agentActionsLabels().button}<`);
  });

  it("takes its labels as props", () => {
    const m = renderToStaticMarkup(<AgentActions pathname="/" labels={{ ...agentActionsLabels(), button: "X-BTN" }} />);
    expect(m).toContain("X-BTN");
    expect(m).toContain('href="/index.md"');
  });
});

describe("proxy: <page>.txt → the plain-text twin", () => {
  const rewritten = (p: string) => proxy(new NextRequest(`http://x.test${p}`)).headers.get("x-middleware-rewrite");

  it("rewrites page twins to /api/md/<page>/?as=txt (the slash keeps the query past trailingSlash)", () => {
    expect(rewritten("/about.txt")).toBe("http://x.test/api/md/about/?as=txt");
    expect(rewritten("/index.txt")).toBe("http://x.test/api/md/index/?as=txt");
    expect(rewritten("/philosopher/articles/x.txt")).toBe("http://x.test/api/md/philosopher/articles/x/?as=txt");
  });

  it("tells the API route the format in a request header, since the handler sees the original URL's query", () => {
    const res = proxy(new NextRequest("http://x.test/about.txt"));
    expect(res.headers.get("x-middleware-request-x-twin-format")).toBe("txt");
  });

  it("leaves llms.txt, llms-full.txt and robots.txt alone, and announces the .txt twin in the Link header", () => {
    for (const p of ["/llms.txt", "/llms-full.txt", "/robots.txt"]) expect(rewritten(p)).toBeNull();
    const link = proxy(new NextRequest("http://x.test/about/")).headers.get("link");
    expect(link).toContain('</about.txt>; rel="alternate"; type="text/plain"');
    expect(link).toContain('</about.md>; rel="alternate"; type="text/markdown"');
  });
});
