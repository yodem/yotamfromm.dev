// The server half of the entry editor pages (/admin/content/<collection>/<id>/ and .../new/): the admin frame, the
// heading and breadcrumbs, the not-found and load-error notices, the template chooser, then the client form.
import Link from "next/link";
import AdminNav, { type AdminSection } from "@/components/admin/AdminNav";
import { isCollectionKey } from "@/lib/cms/collections";
import { MODE_NAME, TYPE_NAME } from "@/components/admin/labels";
import { EDITOR_COPY as T } from "@/lib/cms/editor/copy";
import type { EditorLoad } from "@/lib/cms/editor/load";
import { newEntryHref } from "@/lib/cms/editor/registry";
import EntryEditor from "./EntryEditor";
import "./editor.css";

export function EditorFrame({
  name,
  title,
  crumbs,
  current = "content",
  children,
}: {
  name?: string | null;
  title: string;
  crumbs?: { href: string; label: string }[];
  current?: AdminSection;
  children: React.ReactNode;
}) {
  return (
    <main className="admin-main cms-main">
      <AdminNav current={current} name={name} />
      <div className="cms-ed-head">
        <div>
          {crumbs?.length ? (
            <nav aria-label={T.backToList}>
              <ol className="cms-ed-crumbs">
                {crumbs.map((c) => (
                  <li key={c.href}>
                    <Link href={c.href}>{c.label}</Link>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
          <h1 dir="auto">{title}</h1>
        </div>
      </div>
      {children}
    </main>
  );
}

const listHref = (key: string) => `/admin/content/${key}/`;
const sectionOf = (key: string): AdminSection => (isCollectionKey(key) ? `collection:${key}` : "content");

export default function EditorPage({ load, name, csrf, justCreated, justCommitUrl }: { load: EditorLoad; name?: string | null; csrf: string; justCreated?: boolean; justCommitUrl?: string }) {
  const root = [{ href: "/admin/content/", label: T.backToList }];
  switch (load.kind) {
    case "unknown":
      return (
        <EditorFrame name={name} title={T.editTitle} crumbs={root}>
          <p className="cms-note" role="alert">{T.unknownCollection}</p>
        </EditorFrame>
      );
    case "other":
      return (
        <EditorFrame name={name} title={load.label} crumbs={root}>
          <p className="cms-note" role="status">{T.notItemCollection}</p>
        </EditorFrame>
      );
    case "missing":
    case "load-error": {
      const c = "collection" in load ? load.collection : undefined;
      return (
        <EditorFrame name={name} title={T.editTitle} crumbs={c ? [...root, { href: listHref(c.key), label: c.label }] : root} current={c ? sectionOf(c.key) : "content"}>
          <p className="cms-note" role="alert">{load.kind === "missing" ? T.missing : T.loadError}</p>
        </EditorFrame>
      );
    }
    case "choose-type": {
      const c = load.collection;
      const label = (t: string) => c.create.find((x) => x.type === t)?.label ?? T.templates[t as keyof typeof T.templates].name;
      return (
        <EditorFrame name={name} title={T.newTitle(c.labelOne)} crumbs={[...root, { href: listHref(c.key), label: c.label }]} current={sectionOf(c.key)}>
          <h2>{T.chooseTemplate}</h2>
          <p className="cms-hint">{T.chooseTemplateHint}</p>
          <ul className="cms-templates">
            {c.types.map((t) => (
              <li key={t}>
                <Link href={newEntryHref(c.key, t)}>
                  <strong>{label(t)}</strong>
                  <span>{T.templates[t].hint}</span>
                </Link>
              </li>
            ))}
          </ul>
        </EditorFrame>
      );
    }
    case "ok": {
      const d = load.data;
      const c = d.collection;
      return (
        <EditorFrame
          name={name}
          title={d.intent === "edit" ? (d.title ?? T.editTitle) : T.newTitle(c.create.find((x) => x.type === d.initial.type)?.label ?? c.labelOne)}
          crumbs={[...root, { href: listHref(c.key), label: c.label }]}
          current={sectionOf(c.key)}
        >
          <EntryEditor
            key={`${c.key}:${d.initial.slug || d.initial.type}`}
            collection={{ key: c.key, label: c.label, labelOne: c.labelOne, mode: c.mode, types: c.types }}
            intent={d.intent}
            initial={d.initial}
            options={d.options}
            csrf={csrf}
            typeNames={TYPE_NAME}
            modeName={MODE_NAME[c.mode]}
            draftsVisible={d.draftsVisible}
            coverThumb={d.coverThumb}
            sourceLabel={d.sourceLabel}
            updatedAt={d.updatedAt}
            canRegenerate={d.canRegenerate}
            justCreated={justCreated && d.intent === "edit"}
            justCommitUrl={justCommitUrl}
            version={d.version}
          />
        </EditorFrame>
      );
    }
  }
}
