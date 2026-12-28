import Link from "next/link";
import { COLLECTIONS, type CollectionKey } from "@/lib/cms/collections";
import { CMS_COPY } from "@/lib/cms/copy";
import { MODES } from "@/lib/schema";
import { HE } from "@/i18n/he";
import type { ItemType } from "@/lib/schema";
import { MODE_NAME } from "./labels";
import AdminDrawer from "./AdminDrawer";
import MarkInternal from "./MarkInternal";
import { AreaIcon, ModeIcon, TypeIcon, type AdminArea } from "./icons";

export type AdminSection =
  | "dashboard"
  | "content"
  /** A collection's list view (the topics collection is not the topics screen, so the two never share a key). */
  | `collection:${CollectionKey}`
  | "media"
  | "comments"
  | "newsletter"
  /** The topic backlog editor (/admin/topics/) and the approval screen (/admin/runs/). */
  | "topics"
  | "runs"
  /** The AI section's pages (G24, E1). "ai" alone is its overview. */
  | "ai"
  | "ai:how"
  | "ai:runs"
  | "ai:topics"
  | "ai:voice"
  | "ai:style"
  | "analytics"
  | "analytics:agents";

const t = CMS_COPY.nav;
const TYPE_PLURAL: Record<ItemType, string> = HE.admin.dashboard.types;

interface NavLink {
  key: AdminSection;
  href: string;
  label: string;
  /** A shorter visible text where the group already says the rest ("פוסטים" under "Developer"); `label` stays its name. */
  short?: string;
  icon?: React.ReactNode;
}

interface NavGroup {
  id: string;
  title: string;
  area: AdminArea;
  links: NavLink[];
  /** Indented sub-groups (content: one per mode, then the labels). */
  sub?: { id: string; title: string; mark: React.ReactNode; links: NavLink[]; fold?: boolean }[];
  /** A long group folds (details/summary) and opens by itself when the current page is in it. */
  fold?: boolean;
}

/**
 * The sidebar's groups (r10b AD1, R-UX-39): Overview; Content by mode, then type; Audience; AI; Media; Analytics.
 * Built from the collection registry and MODES, so a new collection or mode lands in its group without an edit here.
 */
function groups(): NavGroup[] {
  const items = COLLECTIONS.filter((c) => c.source === "items");
  const others = COLLECTIONS.filter((c) => c.source !== "items");
  const collection = (c: (typeof COLLECTIONS)[number]): NavLink => ({
    key: `collection:${c.key}`,
    href: `/admin/content/${c.key}/`,
    label: c.label,
    short: c.source === "items" ? TYPE_PLURAL[c.filter.types?.[0] ?? "post"] : undefined,
    icon:
      c.source === "items" ? <TypeIcon type={c.filter.types?.[0] ?? "post"} /> : c.key === "series" ? <TypeIcon type="series" /> : <AreaIcon area="labels" />,
  });
  return [
    { id: "adm-g-overview", title: t.overviewGroup, area: "overview", links: [{ key: "dashboard", href: "/admin/", label: t.dashboard }] },
    {
      id: "adm-g-content",
      title: t.contentGroup,
      area: "content",
      links: [{ key: "content", href: "/admin/content/", label: t.overview }],
      sub: [
        ...MODES.map((m) => ({
          id: `adm-g-mode-${m}`,
          title: MODE_NAME[m],
          mark: <ModeIcon mode={m} />,
          links: items.filter((c) => c.filter.mode === m).map(collection),
        })).filter((g) => g.links.length > 0),
        { id: "adm-g-labels", title: t.labelsGroup, mark: <AreaIcon area="labels" />, links: others.map(collection), fold: true },
      ],
    },
    {
      id: "adm-g-audience",
      title: t.community,
      area: "audience",
      links: [
        { key: "comments", href: "/admin/comments/", label: t.comments },
        { key: "newsletter", href: "/admin/newsletter/", label: t.newsletter },
      ],
    },
    {
      id: "adm-g-ai",
      title: t.ai,
      area: "ai",
      fold: true,
      links: [
        { key: "ai", href: "/admin/ai/", label: t.aiOverview },
        { key: "ai:how", href: "/admin/ai/how/", label: t.aiHow },
        { key: "ai:runs", href: "/admin/ai/runs/", label: t.runs },
        { key: "runs", href: "/admin/runs/", label: t.aiApprovals },
        { key: "ai:topics", href: "/admin/ai/topics/", label: t.topics },
        { key: "topics", href: "/admin/topics/", label: t.aiTopicsEdit },
        { key: "ai:voice", href: "/admin/ai/voice/", label: t.aiVoice },
        { key: "ai:style", href: "/admin/ai/style/", label: t.aiStyle },
      ],
    },
    { id: "adm-g-media", title: t.mediaGroup, area: "media", links: [{ key: "media", href: "/admin/media/", label: t.media }] },
    {
      id: "adm-g-analytics",
      title: t.analyticsGroup,
      area: "analytics",
      links: [
        { key: "analytics", href: "/admin/analytics/", label: t.analytics },
        { key: "analytics:agents", href: "/admin/analytics/agents/", label: t.analyticsAgents },
      ],
    },
  ];
}

/**
 * The admin shell's sidebar. Every admin page renders it as the first child of its <main className="admin-main">;
 * admin.css turns that main into the shell (sidebar + work area). The class "admin-bar" switches the Restrained admin
 * scene on (tokens.css :root:has(.admin-bar)). It also flags the browser as internal for GA4 (MarkInternal): every caller
 * renders it only after adminPage() passed. On a phone the groups sit in a drawer (AdminDrawer).
 */
export default function AdminNav({ current, name }: { current: AdminSection; name?: string | null }) {
  const link = (l: NavLink) => (
    <li key={l.key}>
      <Link href={l.href} aria-current={current === l.key ? "page" : undefined} aria-label={l.short ? l.label : undefined}>
        {l.icon}
        <span>{l.short ?? l.label}</span>
      </Link>
    </li>
  );
  const holds = (links: NavLink[]) => links.some((l) => l.key === current);
  /** A heading, or a summary when the block folds; the list is labelled by it either way. */
  const block = (fold: boolean | undefined, open: boolean, head: React.ReactNode, list: React.ReactNode) =>
    fold ? (
      <details className="adm-fold" open={open || undefined}>
        <summary>{head}</summary>
        {list}
      </details>
    ) : (
      <>
        {head}
        {list}
      </>
    );
  return (
    <div className="admin-bar admin-side" data-admin-nav="">
      <MarkInternal />
      <p className="adm-side-title">{t.label}</p>
      <AdminDrawer open={t.menu} close={t.close}>
        <nav aria-label={t.label}>
          {groups().map((g) => (
            <div key={g.id} className="adm-nav-group" data-group={g.area}>
              {block(
                g.fold,
                holds(g.links),
                <span className="admin-side-head" id={g.id}>
                  <AreaIcon area={g.area} />
                  <span>{g.title}</span>
                </span>,
                <ul aria-labelledby={g.id}>
                  {g.links.map(link)}
                  {g.sub?.map((sub) => (
                    <li key={sub.id} className="adm-nav-sub">
                      {block(
                        sub.fold,
                        holds(sub.links),
                        <span className="adm-nav-subhead" id={sub.id}>
                          {sub.mark}
                          <span>{sub.title}</span>
                        </span>,
                        <ul aria-labelledby={sub.id}>{sub.links.map(link)}</ul>,
                      )}
                    </li>
                  ))}
                </ul>,
              )}
            </div>
          ))}
        </nav>
        <p className="admin-user">
          {name ? (
            <span dir="auto">
              {t.signedInAs} {name}.{" "}
            </span>
          ) : null}
          <a href="/api/auth/signout/">{t.signOut}</a>
        </p>
      </AdminDrawer>
    </div>
  );
}
