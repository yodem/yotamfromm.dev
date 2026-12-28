import AdminBlocked from "@/components/admin/AdminBlocked";
import AiShell from "@/components/admin/ai/AiShell";
import { aiT } from "@/components/admin/ai/copy";
import { readStyleSheets } from "@/components/admin/ai/data";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import { renderMarkdown } from "@/lib/markdown";

export const dynamic = "force-dynamic";
export const generateMetadata = () => adminMetadata(`${aiT("metaTitle")}: ${aiT("sections.style")}`);

/** content/image-style.md, content/character.md and the guide character's poses, read only. */
export default async function AdminAiStyle() {
  const gate = await adminPage("/admin/ai/style/");
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const sheets = await readStyleSheets();
  const [styleHtml, characterHtml] = await Promise.all([
    sheets.imageStyle ? renderMarkdown(sheets.imageStyle) : null,
    sheets.character ? renderMarkdown(sheets.character) : null,
  ]);
  return (
    <AiShell current="style" name={gate.session.user.name} heading={aiT("style.heading")}>
      <p className="ai-intro">{aiT("style.intro")}</p>

      <section aria-labelledby="style-poses">
        <h2 id="style-poses">{aiT("style.poses")}</h2>
        {sheets.poses.length === 0 ? (
          <p role="status">{aiT("style.posesNone")}</p>
        ) : (
          <ul className="ai-poses">
            {sheets.poses.map((p) => {
              const name = aiT(`style.poseNames.${p.pose}`);
              return (
                <li key={p.pose}>
                  <figure>
                    {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnails of static files */}
                    <img src={p.src} alt={aiT("style.poseAlt", { pose: name })} loading="lazy" decoding="async" />
                    <figcaption>{name}</figcaption>
                  </figure>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="ai-columns">
        <section aria-labelledby="style-character" className="ai-card">
          <h2 id="style-character">{aiT("style.character")}</h2>
          {characterHtml ? (
            <div className="ai-doc" lang="en" dir="ltr" dangerouslySetInnerHTML={{ __html: characterHtml }} />
          ) : (
            <p role="status">{aiT("style.missing", { file: "content/character.md" })}</p>
          )}
        </section>
        <section aria-labelledby="style-images" className="ai-card">
          <h2 id="style-images">{aiT("style.imageStyle")}</h2>
          {styleHtml ? (
            <div className="ai-doc" lang="en" dir="ltr" dangerouslySetInnerHTML={{ __html: styleHtml }} />
          ) : (
            <p role="status">{aiT("style.missing", { file: "content/image-style.md" })}</p>
          )}
        </section>
      </div>
    </AiShell>
  );
}
