import Link from "next/link";
import AdminBlocked from "@/components/admin/AdminBlocked";
import AdminNav from "@/components/admin/AdminNav";
import DashboardView from "@/components/admin/dashboard/Dashboard";
import { loadDashboard } from "@/components/admin/dashboard/load";
import { heT } from "@/i18n/he";
import { adminMetadata, adminPage } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";
const D = heT("admin.dashboard");
export const generateMetadata = () => adminMetadata(D("metaTitle"));

/**
 * The admin's front page (r10b AD1, R-UX-39): what waits for him, how much content there is per mode and type, how it
 * is read, and what changed. Every number is read from the stores (dashboard/load.ts); nothing is typed.
 */
export default async function AdminDashboard() {
  const gate = await adminPage("/admin/"); // signed out → sign-in; not the admin → 403 view
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const data = await loadDashboard();
  return (
    <main className="admin-main adm-page">
      <AdminNav current="dashboard" name={gate.session.user.name} />
      <header className="cms-head adm-head">
        <div>
          <h1>{D("title")}</h1>
          <p className="admin-hint">{D("lead")}</p>
        </div>
        <Link href="/admin/content/" className="cms-button cms-button-primary">
          {D("primary")}
        </Link>
      </header>
      <DashboardView data={data} />
    </main>
  );
}
