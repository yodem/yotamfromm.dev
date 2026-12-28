import AdminBlocked from "@/components/admin/AdminBlocked";
import AdminNav from "@/components/admin/AdminNav";
import {
  CommentActivity,
  NewsletterGrowth,
  RangeNav,
  StubBanner,
  TopItems,
  VercelBlock,
} from "@/components/admin/analytics/AnalyticsSections";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import { heT } from "@/i18n/he";
import { loadAnalyticsReport } from "@/lib/analytics/report";
import { loadVercelAnalytics } from "@/lib/analytics/vercel-api";
import type { Range } from "@/lib/analytics/types";

export const dynamic = "force-dynamic";
// google-auth-library needs Node crypto.
export const runtime = "nodejs";
const C = heT("admin.analytics");

export const generateMetadata = () => adminMetadata(C("metaTitle"));

export default async function AdminAnalytics({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const gate = await adminPage("/admin/analytics/"); // signed out → sign-in; not the admin → 403 view
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const q = await searchParams;
  const range: Range = q.range === "month" ? "month" : "week";
  const [report, vercel] = await Promise.all([loadAnalyticsReport(), loadVercelAnalytics()]);

  return (
    <main className="admin-main" data-analytics-range={range}>
      <AdminNav current="analytics" name={gate.session.user.name} />
      <h1>{C("title")}</h1>
      <p>{C("intro")}</p>
      <p className="admin-hint">{C("consentNote")}</p>
      <StubBanner report={report} />
      <RangeNav range={range} />
      <TopItems report={report} range={range} />
      <VercelBlock data={vercel} />
      <NewsletterGrowth report={report} />
      <CommentActivity report={report} />
      <p className="admin-hint">
        {C("summaryHint")} <a href="/api/admin/analytics/summary/">{C("summaryLink")}</a>
      </p>
    </main>
  );
}
