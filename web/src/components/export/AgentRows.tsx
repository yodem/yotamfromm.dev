"use client";

// The rows of "לשימוש עם הסוכן שלך" (r10 F306, R-UX-38), shared by the contents-column block and the floating avatar
// menu so both places stay identical. Rows: copy the page as Markdown, open its .md twin, open /llms.txt (with a small
// copy-the-link button), open the page in Claude, open it in ChatGPT, and Word where pageTwins allows it.
// - Every copy goes through lib/agents/clipboard.ts: the async API first, then a hidden textarea and execCommand (the
//   plain-http review link has no navigator.clipboard). The failure message shows only when both fail (F302).
// - The "Open in" links are plain anchors with the page's absolute .md URL (SITE_URL) inside an encoded Hebrew prompt,
//   so they work without JS; they open a new tab with rel="noopener".
// - Which rows exist comes from pageTwins(pathname); this component names no mode and no route.
import { useState, useSyncExternalStore } from "react";
import { copyText, fetchText, prefetchText } from "@/lib/agents/clipboard";
import type { AgentActionsLabels } from "@/lib/agents/export-copy";
import { pageTwins } from "@/lib/agents/page-twins";

export interface AgentRowsProps {
  /** The page path ("/developer/blog/x/"). */
  pathname: string;
  /** The site's absolute origin (SITE_URL, from the server half). */
  siteUrl: string;
  labels: AgentActionsLabels;
  /** Called after "copy page" succeeds (the export panel counts it; the avatar menu does not). */
  onCopiedPage?: () => void;
  /** Called when the Word link is followed (the export panel sends the consent-gated download event; the avatar menu does not). */
  onDownloadWord?: () => void;
}

const subscribe = () => () => {};
const originNow = () => window.location.origin;
const originServer = () => "";

type IconName = "copy" | "file" | "list" | "external" | "word";
const PATHS: Record<IconName, string> = {
  copy: "M9 9h10v11H9zM5 15V4h10",
  file: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  list: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  word: "M12 4v11m0 0-4-4m4 4 4-4M5 19h14",
};

function Icon({ name }: { name: IconName }) {
  return (
    <svg className="agent-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export const askUrl = (host: "claude" | "chatgpt", prompt: string): string =>
  host === "claude" ? `https://claude.ai/new?q=${encodeURIComponent(prompt)}` : `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`;

export default function AgentRows({ pathname, siteUrl, labels: L, onCopiedPage, onDownloadWord }: AgentRowsProps) {
  const [status, setStatus] = useState("");
  const origin = useSyncExternalStore(subscribe, originNow, originServer);
  const twins = pageTwins(pathname);
  const mdFile = twins.md.split("/").pop() ?? "index.md";
  const prompt = L.prompt.replace("{url}", `${siteUrl}${twins.md}`);

  const copyPage = async () => {
    const text = await fetchText(twins.md);
    const ok = text !== null && (await copyText(text));
    setStatus(ok ? L.copied : L.copyFailed);
    if (ok) onCopiedPage?.();
  };
  const copyLlms = async () => setStatus((await copyText(`${origin}/llms.txt`)) ? L.copied : L.copyFailed);

  return (
    <>
      <ul className="agent-rows">
        <li>
          <button type="button" className="agent-row" data-ga-agent="copy_page" onClick={copyPage} onPointerEnter={() => prefetchText(twins.md)} onFocus={() => prefetchText(twins.md)}>
            <Icon name="copy" />
            <span className="agent-label">{L.copyPage}</span>
            <span className="agent-hint">{L.copyPageHint}</span>
          </button>
        </li>
        <li>
          <a className="agent-row" data-ga-agent="view_md" href={twins.md} target="_blank" rel="noopener">
            <Icon name="file" />
            <span className="agent-label">{L.viewMd}</span>
            <span className="agent-hint agent-mono">
              {mdFile}
            </span>
          </a>
        </li>
        <li className="agent-row-pair">
          <a className="agent-row" data-ga-agent="open_llms" href="/llms.txt" target="_blank" rel="noopener">
            <Icon name="list" />
            <span className="agent-label">
              {L.llms}
            </span>
            <span className="agent-hint">{L.llmsHint}</span>
          </a>
          <button type="button" className="agent-copy-link" data-ga-agent="copy_llms_link" onClick={copyLlms} aria-label={L.copyLlmsLink} title={L.copyLlmsLink}>
            <Icon name="copy" />
          </button>
        </li>
        <li>
          <a className="agent-row" data-ga-agent="open_claude" href={askUrl("claude", prompt)} target="_blank" rel="noopener">
            <Icon name="external" />
            <span className="agent-label">{L.openClaude}</span>
            <span className="agent-hint agent-mono">
              {L.openClaudeHint}
            </span>
          </a>
        </li>
        <li>
          <a className="agent-row" data-ga-agent="open_chatgpt" href={askUrl("chatgpt", prompt)} target="_blank" rel="noopener">
            <Icon name="external" />
            <span className="agent-label">{L.openChatgpt}</span>
            <span className="agent-hint agent-mono">
              {L.openChatgptHint}
            </span>
          </a>
        </li>
        {twins.docx ? (
          <li>
            <a className="agent-row" data-ga-agent="download_docx" rel="nofollow" href={twins.docx} download onClick={() => onDownloadWord?.()}>
              <Icon name="word" />
              <span className="agent-label">{L.downloadDocx}</span>
              <span className="agent-hint agent-mono">
                {L.downloadDocxHint}
              </span>
            </a>
          </li>
        ) : null}
      </ul>
      <p className="export-status agent-status" role="status" aria-live="polite">
        {status}
      </p>
    </>
  );
}
