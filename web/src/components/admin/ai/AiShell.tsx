import AdminNav, { type AdminSection } from "@/components/admin/AdminNav";
import "./ai.css";

export type AiSection = "overview" | "how" | "topics" | "runs" | "voice" | "style";

/** Which sidebar link is current for each AI page (the sidebar's AI group replaced the section's own tabs, r10b). */
const NAV: Record<AiSection, AdminSection> = {
  overview: "ai",
  how: "ai:how",
  topics: "ai:topics",
  runs: "ai:runs",
  voice: "ai:voice",
  style: "ai:style",
};

/** The admin "AI" section's frame: the admin sidebar (its AI group lists every AI page) and the page heading. */
export default function AiShell({
  current,
  name,
  heading,
  children,
}: {
  current: AiSection;
  name?: string | null;
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <main className="admin-main ai-main">
      <AdminNav current={NAV[current]} name={name} />
      <h1>{heading}</h1>
      {children}
    </main>
  );
}
