// The server-side PDF of the CV (r6 G25), through the one shared PDF renderer of the G27 export panel
// (lib/agents/pdf.ts: embedded font, no browser), in English and left-to-right (r12). The CV goes in as Markdown (cvMarkdown), so the PDF holds
// exactly the published facts the page shows. If the renderer throws (for example a missing font file), this
// returns null: /api/cv/pdf/ answers 503 and the page's button falls back to the browser's print-to-PDF.
import { markdownToPdf } from "@/lib/agents/pdf";
import { CV_COPY } from "./copy";
import { splitSkills, type CvDoc } from "./cv-data";

export type CvProject = { title: string; summary: string; url: string };

/** The CV as Markdown: the name, then each section; projects after experience (or the summary). */
export function cvMarkdown(cv: CvDoc, projects: CvProject[], employerLine: string): string {
  const out: string[] = [`# ${CV_COPY.name}: ${CV_COPY.title}`, "", `${CV_COPY.now}: ${employerLine}`, ""];
  const projectsMd = projects.length
    ? [`## ${CV_COPY.sections.projects}`, "", ...projects.map((p) => `- **${p.title}**${p.summary ? `: ${p.summary}` : ""}`), ""]
    : [];
  const anchor = cv.sections.find((s) => s.key === "experience")?.key ?? cv.sections.find((s) => s.key === "summary")?.key;
  if (!anchor) out.push(...projectsMd);
  for (const s of cv.sections) {
    out.push(`## ${s.title}`, "");
    for (const g of s.groups) {
      if (g.org) out.push(`### ${g.org}`, "");
      for (const e of g.entries) {
        if (s.key === "skills")
          for (const part of splitSkills(e.text)) out.push(`- ${part.label ? `**${part.label}:** ` : ""}${part.items.join(", ")}`);
        else out.push(g.entries.length > 1 || g.org ? `- ${e.text}` : e.text);
      }
      out.push("");
    }
    if (s.key === anchor) out.push(...projectsMd);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

export async function renderCvPdf(cv: CvDoc, projects: CvProject[], employerLine: string, siteUrl: string): Promise<Uint8Array | null> {
  try {
    return markdownToPdf(cvMarkdown(cv, projects, employerLine), {
      title: `${CV_COPY.title}: ${CV_COPY.name}`,
      author: CV_COPY.name,
      meta: [`${siteUrl}/developer/cv/`],
      footer: `${CV_COPY.name} · ${siteUrl}/developer/cv/`,
      lang: "en",
    });
  } catch {
    return null;
  }
}
