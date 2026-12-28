import AdminBlocked from "@/components/admin/AdminBlocked";
import { MODE_NAME } from "@/components/admin/labels";
import AiShell from "@/components/admin/ai/AiShell";
import { aiT } from "@/components/admin/ai/copy";
import { readVoiceProfiles } from "@/components/admin/ai/data";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import { renderMarkdown } from "@/lib/markdown";

export const dynamic = "force-dynamic";
export const generateMetadata = () => adminMetadata(`${aiT("metaTitle")}: ${aiT("sections.voice")}`);

/** voice/<mode>.md, read only. The files are written in English (the pipeline's working language), so lang="en". */
export default async function AdminAiVoice() {
  const gate = await adminPage("/admin/ai/voice/");
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const profiles = await readVoiceProfiles();
  const html = await Promise.all(profiles.map((p) => (p.text ? renderMarkdown(p.text) : Promise.resolve(null))));
  return (
    <AiShell current="voice" name={gate.session.user.name} heading={aiT("voice.heading")}>
      <p className="ai-intro">{aiT("voice.intro")}</p>
      <div className="ai-columns">
        {profiles.map((p, i) => (
          <section key={p.mode} aria-labelledby={`voice-${p.mode}`} className="ai-card">
            <h2 id={`voice-${p.mode}`}>{MODE_NAME[p.mode]}</h2>
            <p className="admin-hint">
              {aiT("voice.file")}{" "}
              <bdi dir="ltr">voice/{p.mode}.md</bdi>
            </p>
            {html[i] ? (
              <details>
                <summary>{aiT("voice.show")}</summary>
                <div className="ai-doc" lang="en" dir="ltr" dangerouslySetInnerHTML={{ __html: html[i] as string }} />
              </details>
            ) : (
              <p role="status">{aiT("voice.missing")}</p>
            )}
          </section>
        ))}
      </div>
    </AiShell>
  );
}
