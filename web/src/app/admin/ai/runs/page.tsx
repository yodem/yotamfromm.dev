import AdminBlocked from "@/components/admin/AdminBlocked";
import AiShell from "@/components/admin/ai/AiShell";
import { aiT } from "@/components/admin/ai/copy";
import LoopCard from "@/components/admin/ai/LoopCard";
import { loopViews, runStoreOrNull } from "@/components/admin/ai/load";
import { adminMetadata, adminPage } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";
export const generateMetadata = () => adminMetadata(`${aiT("metaTitle")}: ${aiT("sections.runs")}`);

export default async function AdminAiRuns() {
  const gate = await adminPage("/admin/ai/runs/");
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const store = await runStoreOrNull();
  const runs = store ? await store.list(200).catch(() => null) : null;
  const views = runs ? await loopViews(runs) : [];
  return (
    <AiShell current="runs" name={gate.session.user.name} heading={aiT("runs.heading")}>
      {runs === null ? (
        <p className="admin-notice" role="status">
          {aiT("notConfigured")}
        </p>
      ) : views.length === 0 ? (
        <p role="status">{aiT("runs.empty")}</p>
      ) : (
        <div className="ai-grid">
          {views.map((v) => (
            <LoopCard key={v.loop.key} loop={v.loop} files={v.files} published={v.published} />
          ))}
        </div>
      )}
    </AiShell>
  );
}
