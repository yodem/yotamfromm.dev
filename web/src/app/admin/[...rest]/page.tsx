import { notFound } from "next/navigation";
import AdminBlocked from "@/components/admin/AdminBlocked";
import { adminPage } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

// Unknown /admin/* paths: the allowlist first (sign-in redirect / 403 view), then the 404 for the admin.
export default async function AdminUnknown({ params }: { params: Promise<{ rest: string[] }> }) {
  const { rest } = await params;
  const gate = await adminPage(`/admin/${rest.map(encodeURIComponent).join("/")}/`);
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  notFound();
}
