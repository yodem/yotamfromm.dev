import AboutPage from "@/components/about/AboutPage";
import Employer from "@/components/Employer";
import { getPage } from "@/lib/content";
import { renderMarkdown } from "@/lib/markdown";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbList, pageGraph, profilePage } from "@/lib/seo/jsonld";
import { pageMetadata } from "@/lib/metadata";

export function generateMetadata() {
  const page = getPage("about");
  return pageMetadata("/about/", page.title, page.summary);
}

// r7 A1-A4: the about page in the home scene (components/about/AboutPage.tsx, styles/about.css).
export default async function About() {
  const page = getPage("about");
  return (
    <>
      <JsonLd
        data={pageGraph(
          profilePage({ path: "/about/", name: page.title, dateCreated: page.updatedAt, dateModified: page.updatedAt }),
          breadcrumbList([{ name: "בית", path: "/" }, { name: page.title, path: "/about/" }]),
        )}
      />
      <AboutPage title={page.title} summary={page.summary} html={await renderMarkdown(page.body, "he")} />
      <div className="about-foot">
        <Employer />
      </div>
    </>
  );
}
