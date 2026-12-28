import type { ReactNode } from "react";
import SceneHead from "@/components/scene/SceneHead";

// The head of a Philosopher index (articles, a series, a category, a tag): the short opener on the rose cloth, the one h1
// and an optional lead line under it. No kicker above the title.
export default function ListHead({ title, lead }: { title: ReactNode; lead?: ReactNode }) {
  return <SceneHead mode="philosopher" title={title} intro={lead} className="ph-listhead" />;
}
