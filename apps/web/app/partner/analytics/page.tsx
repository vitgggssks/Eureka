import { requireUser } from "@/lib/auth";
import { db, partnerGrants } from "@/lib/store";
import { DataTable } from "@/components/table";
import { Stat } from "@/components/ui";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function PartnerAnalyticsPage() {
  await dbReady;
  const user = requireUser();;
  const mine = partnerGrants(user);
  const rows = mine.map((g) => ({
    id: g.id, title: g.title, views: db.views[g.id] || 0, clicks: db.clicks[g.id] || 0,
    ctr: db.views[g.id] ? Math.round(((db.clicks[g.id] || 0) / db.views[g.id]) * 1000) / 10 : null
  }));
  const totalViews = rows.reduce((a, r) => a + r.views, 0);
  const totalClicks = rows.reduce((a, r) => a + r.clicks, 0);
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-ink">Applications & Audience Analytics</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat value={totalViews} label="Total views" hint="Real per-instance counters" />
        <Stat value={totalClicks} label="Clicks to official portal" />
        <Stat value={totalViews ? `${Math.round((totalClicks / totalViews) * 1000) / 10}%` : "—"} label="Click-through rate" />
      </div>
      <DataTable
        columns={[
          { key: "title", label: "Program" },
          { key: "views", label: "Views", format: "num" },
          { key: "clicks", label: "Clicks", format: "num" },
          { key: "ctr", label: "CTR, %", format: "num" }
        ]}
        rows={rows}
        empty="No analytics yet — publish programs and share links."
      />
      <p className="text-xs text-muted">Application-level analytics (how many applicants started tracking your program) aggregates from the Postgres-backed API across the whole platform in production.</p>
    </div>
  );
}
