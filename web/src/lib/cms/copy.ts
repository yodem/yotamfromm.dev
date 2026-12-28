// Hebrew copy for the CMS shell and list views (G23), from messages/he.json (admin.cms). Server components only.
// Templates with {n} or {name} (list.selected, bulk.confirmTrash, saved.remove) stay raw: the browser fills them in.
// No invented facts: every string describes the screen, never Yotam.
import { HE, heT } from "@/i18n/he";

const C = HE.admin.cms;
const t = () => heT("admin.cms");

export const CMS_COPY = {
  nav: C.nav,
  overview: C.overview,
  list: {
    ...C.list,
    metaTitle: (label: string) => t()("list.metaTitle", { label }),
    total: (n: number) => t()("list.total", { n }),
    shown: (n: number, total: number) => t()("list.shown", { n, total }),
    caption: (label: string) => t()("list.caption", { label }),
    sortBy: (col: string) => t()("list.sortBy", { col }),
    select: (title: string) => t()("list.select", { title }),
  },
  bulk: {
    ...C.bulk,
    publishCheckedLabel: (id: string) => t()("bulk.publishCheckedLabel", { id }),
  },
  result: {
    ...C.result,
    outcome: C.result.outcome as Record<string, string>,
    error: C.result.error as Record<string, string>,
  },
  saved: C.saved,
  status: C.status as Record<string, string>,
};
