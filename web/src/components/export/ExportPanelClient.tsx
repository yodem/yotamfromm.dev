"use client";

// The export panel (r6 G27): a small "ייצוא" disclosure in the page head of every content page, the same in all
// three modes. It offers the page as Markdown (copy or download), PDF and Word (server-generated downloads), and the
// agent URLs ("לסוכנים"): the page's .md twin and the site's /llms.txt, with one button that copies a ready line.
// - A disclosure (button + region), not an ARIA menu: Tab moves through the actions, Escape closes and returns focus
//   to the button, a click outside closes it. Results are announced in a polite live region.
// - Counting (G28) is server-side: the download and copy routes count themselves; the agent-line copy posts one
//   beacon. GA4 gets matching file_download / share events only when the reader has granted consent.
// - Without JS the button does nothing and nothing else depends on it (the twins and /llms.txt stay linked in <head>).
// - The button reads "הורדה · גם לסוכנים" (r14, reader: "ל-agents" read as an export to agents.md): the panel also holds the agent rows that used to sit as an always-open block
//   in the reading flow (AgentRows, "לשימוש עם ה-agent שלך"). Those rows already cover copy-as-Markdown, the .md twin,
//   llms.txt and Word, so the panel keeps only what they do not: the .md and PDF downloads and the ready agent line.
// - Under 48rem the panel is a bottom sheet (fixed, rounded top, at most 80% of the height, scrolls) over a backdrop;
//   from 48rem a popover under the button. Escape and a click on the backdrop or outside close it; focus returns to
//   the button. No slide under prefers-reduced-motion (export.css).
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { gaEvent } from "@/lib/analytics/ga-events";
import { copyText } from "@/lib/agents/clipboard";
import type { ExportCopy } from "@/lib/agents/export-copy";
import { exportUrl, markdownPath, type ExportFormat } from "@/lib/agents/twin";
import AgentRows from "./AgentRows";
import "./agent-block.css";
import "./export.css";

export interface ExportPanelProps {
  /** The page URL or path ("/philosopher/posts/x/"). */
  url: string;
  /** The page's Markdown twin URL or path ("/philosopher/posts/x.md"). */
  mdUrl: string;
  title: string;
}

/** The labels come from the server wrapper (ExportPanel.tsx, messages/he.json "export"): he.json is never bundled. */
export interface ExportPanelClientProps extends ExportPanelProps {
  copy: ExportCopy;
  /** The site's absolute origin for the "open in" prompts (from the server half). */
  siteUrl?: string;
}

const subscribe = () => () => {};
const originNow = () => window.location.origin;
const originServer = () => "";

/** The site path of a URL or path. */
function pathOf(u: string): string {
  try {
    return new URL(u, "http://x.invalid").pathname;
  } catch {
    return "/";
  }
}

export default function ExportPanelClient({ url, mdUrl, title, copy: C, siteUrl = "" }: ExportPanelClientProps) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  // Whether the open panel is the modal sheet (under 48rem). Tracked only while open, so the query listener goes with it.
  const [sheet, setSheet] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const panelId = `${id}-panel`;
  const origin = useSyncExternalStore(subscribe, originNow, originServer);

  const pagePath = pathOf(url);
  const mdPath = pathOf(mdUrl || markdownPath(pagePath));
  const absMd = `${origin}${mdPath}`;
  const fileName = pagePath.split("/").filter(Boolean).pop() ?? "index";

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, close]);

  // The breakpoint can change while the panel is open (rotation, a window resize): follow it, and let the effects below
  // install or remove the sheet's behaviour. Closed, nothing listens.
  useEffect(() => {
    if (!open) {
      setSheet(false);
      return;
    }
    const mq = window.matchMedia("(min-width: 48rem)");
    const sync = () => setSheet(!mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [open]);

  // Under 48rem the panel is a modal sheet: the rest of the page is inert (every sibling along the way from <body> down
  // to the export root; only what this effect changed is restored, so an already-inert element stays as it was).
  useEffect(() => {
    if (!open || !sheet || !root.current) return;
    const changed: HTMLElement[] = [];
    for (let node: HTMLElement | null = root.current; node && node !== document.documentElement; node = node.parentElement) {
      for (const sib of node.parentElement?.children ?? []) {
        if (sib === node || !(sib instanceof HTMLElement) || sib.inert || /^(SCRIPT|STYLE|LINK)$/.test(sib.tagName)) continue;
        sib.inert = true;
        changed.push(sib);
      }
    }
    return () => {
      for (const el of changed) el.inert = false;
    };
  }, [open, sheet]);

  // Focus moves into the sheet, Tab and Shift+Tab stay inside, and Escape works wherever focus is. From 48rem it is a
  // disclosure popover and focus stays where it is.
  useEffect(() => {
    if (!open || !sheet) return;
    const panel = document.getElementById(panelId);
    if (!panel) return;
    const items = () => [...panel.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
    items()[0]?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close(true);
        return;
      }
      if (e.key !== "Tab") return;
      const list = items();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      const inside = panel.contains(document.activeElement);
      if (e.shiftKey && (!inside || document.activeElement === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (!inside || document.activeElement === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, sheet, panelId, close]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      e.stopPropagation();
      close(true);
    }
  };

  const download = (format: ExportFormat) => {
    gaEvent("file_download", { file_extension: format, file_name: `${fileName}.${format}`, link_url: exportUrl(format, pagePath), page_path: pagePath });
  };

  // "Copy page" copies the prefetched .md twin (so the clipboard write keeps the tap's activation); the counted copy
  // route is then hit once in the background, as the old copy-Markdown button was counted (G28).
  const countMarkdownCopy = () => {
    gaEvent("share", { method: "copy_markdown", item_id: pagePath });
    fetch(exportUrl("md", pagePath, { copy: true }), { credentials: "same-origin", keepalive: true }).catch(() => {});
  };

  const copyAgentLine = async () => {
    const ok = await copyText(C.agentLine.replace("{mdUrl}", absMd).replace("{title}", title));
    setStatus(ok ? C.copied : C.copyFailed);
    if (!ok) return;
    gaEvent("share", { method: "agents", item_id: pagePath });
    // One beacon; a failure (no database, offline) changes nothing for the reader.
    fetch("/api/export/track/", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "agents", path: pagePath }),
      keepalive: true,
    }).catch(() => {});
  };

  return (
    <div className="export" ref={root} onKeyDown={onKey} data-ga-source="export_panel">
      <button
        ref={button}
        type="button"
        className="export-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        data-ga-menu=""
        onClick={() => (open ? close(false) : (setStatus(""), setOpen(true)))}
      >
        <svg className="export-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M4 17v3h16v-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {`${C.button} · ${C.actions.button}`}
      </button>
      {open ? <div className="export-backdrop" onClick={() => close(true)} aria-hidden="true" /> : null}
      <div
        id={panelId}
        className="export-panel"
        role={open && sheet ? "dialog" : "region"}
        aria-modal={open && sheet ? true : undefined}
        aria-label={C.menuLabel}
        hidden={!open}
      >
        <section className="export-group" aria-labelledby={`${id}-files`}>
          <p className="export-head" id={`${id}-files`}>
            {`${C.markdown} · ${C.pdf}`}
          </p>
          <a className="export-action" data-ga-agent="download_md" rel="nofollow" href={exportUrl("md", pagePath)} download={`${fileName}.md`} onClick={() => download("md")}>
            {C.downloadMarkdown}
          </a>
          <a className="export-action" data-ga-agent="download_pdf" rel="nofollow" href={exportUrl("pdf", pagePath)} download={`${fileName}.pdf`} onClick={() => download("pdf")}>
            {C.downloadPdf}
          </a>
        </section>
        <section className="export-group" aria-labelledby={`${id}-agents`}>
          <p className="export-head" id={`${id}-agents`}>
            {C.actions.title}
          </p>
          <p className="export-hint">{C.agentsHint}</p>
          <AgentRows pathname={pagePath} siteUrl={siteUrl} labels={C.actions} onCopiedPage={countMarkdownCopy} onDownloadWord={() => download("docx")} />
          <button type="button" className="export-action export-primary" data-ga-agent="copy_agent_line" onClick={copyAgentLine}>
            {C.copyAgentLine}
          </button>
        </section>
        <p className="export-status" role="status" aria-live="polite">
          {status}
        </p>
        <button type="button" className="export-close" data-ga-agent="close_menu" onClick={() => close(true)}>
          {C.close}
        </button>
      </div>
    </div>
  );
}

