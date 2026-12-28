import ModeTagPage, { modeTagMetadata, type TagParams } from "@/components/ModeTagPage";
import { tagsOf } from "@/lib/content";
import "@/styles/together.css";
import "@/styles/reading.css";

export const dynamicParams = false;
export const generateStaticParams = () => tagsOf("together").map((tag) => ({ tag }));
export const generateMetadata = (p: TagParams) => modeTagMetadata("together", p);

export default function Page(p: TagParams) {
  return <ModeTagPage mode="together" {...p} />;
}
