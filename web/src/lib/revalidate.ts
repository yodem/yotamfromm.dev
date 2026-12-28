// The public pages are prerendered. In the supported local editor mode (`next start` with E2E_STUB) a content change
// must reach them without a rebuild: after every create, edit, publish, unpublish or delete, drop the cached copies of
// every surface that shows the post. (v3 paths, Hebrew only, no locale prefix; the v1 editor's "dev" | "phil".)
import { revalidatePath } from "next/cache";
import type { Scene } from "./twins";

type Target = { path: string; type?: "layout" | "page" };

const PLACES: Record<Scene, { post: string; home: string; index?: string }> = {
  dev: { post: "/developer/blog", home: "/developer", index: "/developer/blog" },
  phil: { post: "/philosopher/posts", home: "/philosopher" },
};

/**
 * Every public surface that renders or lists the post (no trailing slash: the pathname Next caches under).
 * The feeds and the sitemap are route handlers: Next tags them `<route>/route`, which only a `layout`-type revalidation of
 * their parent segment reaches, so they are revalidated by that (all `/rss/*` feeds).
 */
export function postTargets(scene: Scene, slug: string): Target[] {
  const p = PLACES[scene];
  return [
    { path: `${p.post}/${slug}` }, // the post page itself
    ...(p.index ? [{ path: p.index }] : []), // the mode's writing index
    { path: p.home }, // the mode's home (latest posts)
    { path: "/" }, // the home page (newest per door)
    { path: "/rss", type: "layout" as const },
    { path: "/sitemap.xml", type: "layout" as const },
  ];
}

export function revalidatePost(scene: Scene, slug: string): void {
  for (const t of postTargets(scene, slug)) {
    if (t.type) revalidatePath(t.path, t.type);
    else revalidatePath(t.path);
  }
}
