import Employer from "@/components/Employer";
import PageHead from "@/components/PageHead";
import { CV_COPY } from "@/components/cv/copy";
import { loadCv } from "@/components/cv/cv-data";
import CvView from "@/components/cv/CvView";
import { cvProjects } from "@/components/cv/projects";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbList, pageGraph } from "@/lib/seo/jsonld";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/developer.css";
import "@/components/cv/cv.css";
import "@/styles/cv.css";

export function generateMetadata() {
  return pageMetadata("/developer/cv/", CV_COPY.title, CV_COPY.description);
}

// r6 G25, r7 C1-C4: the CV as a life timeline from content/cv-facts.json (published facts and the r7-c2 overrides, cv-data.ts);
// projects come from the published developer project items. Static: the CMS's publish refreshes it on rebuild.
export default function Cv() {
  return (
    <div className="dev dev-cv-page">
      <JsonLd
        data={pageGraph(
          breadcrumbList([{ name: "Home", path: "/" }, { name: "Developer", path: "/developer/" }, { name: CV_COPY.title, path: "/developer/cv/" }]),
        )}
      />
      <PageHead title={CV_COPY.title} />
      <CvView cv={loadCv()} projects={cvProjects()} employer={<Employer mode="developer" />} />
    </div>
  );
}
