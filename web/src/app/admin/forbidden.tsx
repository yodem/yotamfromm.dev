import AdminBlocked from "@/components/admin/AdminBlocked";
import { adminForbiddenCopy } from "@/components/errors/copy";

// What forbidden() shows under /admin (HTTP 403): the admin's own 403 design (admin-403 pose, generic line, sign out and
// back to the site), inside the bare admin <html>.
export default function AdminForbidden() {
  return (
    <>
      <title>{adminForbiddenCopy().title}</title>
      <AdminBlocked gate={{ kind: "forbidden" }} />
    </>
  );
}
