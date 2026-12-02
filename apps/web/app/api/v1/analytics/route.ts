import { NextResponse } from "next/server";
import { db, platformStats } from "@/lib/store";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

/** GET /api/v1/analytics — real platform statistics (view/click counters
 *  from this instance + catalog structure). No fabricated numbers. */
export async function GET() {
  await dbReady;
  const stats = platformStats();
  const views = Object.entries(db.views).map(([grantId, v]) => ({ grantId, views: v, clicks: db.clicks[grantId] || 0 }));
  views.sort((a, b) => b.views - a.views);
  return NextResponse.json({
    catalog: stats,
    engagement: {
      totalViews: Object.values(db.views).reduce((a, b) => a + b, 0),
      totalClicks: Object.values(db.clicks).reduce((a, b) => a + b, 0),
      top: views.slice(0, 10)
    },
    users: { total: db.users.length, partners: db.users.filter((u) => u.role === "partner").length },
    note: "Counters are per-instance (demo mode). The Postgres-backed API aggregates across the full platform. Funding aggregates approximate EUR→USD ×1.09, GBP→USD ×1.27 (static rates, display only)."
  });
}
