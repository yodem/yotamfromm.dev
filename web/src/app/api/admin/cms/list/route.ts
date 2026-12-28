import { otherMethod, requireAdminApi } from "@/lib/admin-guard";
import { getCollection } from "@/lib/cms/collections";
import { listPage, parseListQuery } from "@/lib/cms/list";
import { loadRows } from "@/lib/cms/rows";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

/** One page of a collection list as JSON (G23): ?collection=<key>&q&filters&sort&dir&limit&cursor. Read-only. */
export async function GET(req: Request) {
  const admin = await requireAdminApi(); // 503 unconfigured, 401 signed out, 403 not the allowlisted admin
  if (admin instanceof Response) return admin;
  const url = new URL(req.url);
  const c = getCollection(url.searchParams.get("collection") ?? "");
  if (!c) return json({ error: "unknown_collection" }, 404);
  const q = parseListQuery(c, Object.fromEntries(url.searchParams));
  let rows;
  try {
    rows = await loadRows(c);
  } catch {
    return json({ error: "store_invalid" }, 500);
  }
  const page = listPage(c, rows, q);
  return json({ collection: c.key, total: page.total, next: page.next ?? null, cursorReset: page.cursorReset, rows: page.rows.map(({ text: _t, ...r }) => r) });
}

export { otherMethod as POST, otherMethod as PUT, otherMethod as PATCH, otherMethod as DELETE, otherMethod as OPTIONS };
