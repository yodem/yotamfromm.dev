"use client";

import { useState } from "react";

// "Download CV": the server PDF when /api/cv/pdf/ has a renderer (200, application/pdf); otherwise the browser's
// print dialog, where the CV's print stylesheet makes the same page a clean PDF ("Save as PDF").
export const CV_PDF_URL = "/api/cv/pdf/";

/** The labels come from the server (CvView, messages/he.json "cv"): he.json is never bundled for the browser. */
export default function DownloadCv({ label, hint }: { label: string; hint: string }) {
  const [busy, setBusy] = useState(false);
  async function onClick() {
    setBusy(true);
    try {
      const res = await fetch(CV_PDF_URL, { method: "HEAD" });
      if (res.ok && (res.headers.get("content-type") ?? "").includes("application/pdf")) {
        window.location.assign(CV_PDF_URL);
        return;
      }
    } catch {
      // offline or blocked: fall through to print
    } finally {
      setBusy(false);
    }
    window.print();
  }
  return (
    <div className="cv-download">
      <button type="button" className="btn btn-primary" onClick={onClick} aria-busy={busy} aria-describedby="cv-download-hint">
        {label}
      </button>
      <p id="cv-download-hint" className="cv-hint">{hint}</p>
    </div>
  );
}
