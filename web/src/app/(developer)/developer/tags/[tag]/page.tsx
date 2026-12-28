import ModeTagPage, { modeTagMetadata, type TagParams } from "@/components/ModeTagPage";
import { tagsOf } from "@/lib/content";
import "@/styles/developer.css";
import "@/styles/reading.css";

export const dynamicParams = false;
export const generateStaticParams = () => tagsOf("developer").map((tag) => ({ tag }));
export const generateMetadata = (p: TagParams) => modeTagMetadata("developer", p);

export default function Page(p: TagParams) {
  return <ModeTagPage mode="developer" {...p} />;
}
