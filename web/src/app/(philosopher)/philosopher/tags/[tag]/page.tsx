import ModeTagPage, { modeTagMetadata, type TagParams } from "@/components/ModeTagPage";
import { tagsOf } from "@/lib/content";
import "@/styles/philosopher.css";

export const dynamicParams = false;
export const generateStaticParams = () => tagsOf("philosopher").map((tag) => ({ tag }));
export const generateMetadata = (p: TagParams) => modeTagMetadata("philosopher", p);

export default function Page(p: TagParams) {
  return <ModeTagPage mode="philosopher" {...p} />;
}
