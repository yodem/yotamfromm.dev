import { CV_COPY } from "@/components/cv/copy";
import { loadCv } from "@/components/cv/cv-data";
import { renderCvPdf } from "@/components/cv/pdf";
import { cvProjects } from "@/components/cv/projects";
import { siteUrl } from "@/lib/site";
import { getTranslations } from "next-intl/server";

// r6 G25 "Download CV": the PDF of the published CV (the same published facts as /developer/cv/), rendered in English by the
// shared PDF renderer (lib/agents/pdf.ts). If rendering fails it answers 503 and the page's button falls
// back to the browser's print-to-PDF. Public and read-only: no cookies, no input.
export const dynamic = "force-dynamic";

async function respond(head: boolean): Promise<Response> {
  const t = await getTranslations({ locale: "en", namespace: "employer" });
  const pdf = await renderCvPdf(loadCv(), cvProjects(), t("line"), siteUrl());
  if (!pdf) {
    return new Response(head ? null : CV_COPY.pdfUnavailable, {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
  return new Response(head ? null : new Blob([new Uint8Array(pdf)], { type: "application/pdf" }), {
    status: 200,
    headers: {
      "content-type": "application/pdf",
      "content-disposition": 'attachment; filename="yotam-fromm-cv.pdf"',
      "cache-control": "public, max-age=3600",
    },
  });
}

export const GET = () => respond(false);
export const HEAD = () => respond(true);
