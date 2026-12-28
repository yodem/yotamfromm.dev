import { notFound } from "next/navigation";
import HowComponentPage from "@/components/developer/how-i-work/HowComponentPage";
import { loadHowComponents } from "@/components/developer/how-i-work/components";
import PageHead from "@/components/PageHead";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/developer.css";
import "@/styles/reading.css";

type P = { params: Promise<{ component: string }> };
// One page per component file; an unknown slug is a 404 and no new slug renders at runtime.
export const dynamicParams = false;
export const generateStaticParams = () => loadHowComponents().map((c) => ({ component: c.slug }));
const find = (slug: string) => loadHowComponents().find((c) => c.slug === slug);

export async function generateMetadata({ params }: P) {
  const c = find((await params).component);
  if (!c) return {};
  return pageMetadata(`/developer/how-i-work/${c.slug}/`, c.title, c.summary);
}

// "איך אני עובד", one component (r10 H8, R-SS-28): the practices and why, from the Trove pages named at the end.
export default async function Page({ params }: P) {
  const c = find((await params).component);
  if (!c) notFound();
  return (
    <div className="dev dev-index wide-index">
      {c.body ? null : <PageHead title={c.title} lead={c.summary} dir="auto" />}
      <HowComponentPage component={c} />
    </div>
  );
}
