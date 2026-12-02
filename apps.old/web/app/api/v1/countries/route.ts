import { NextResponse } from "next/server";
import { db, platformStats } from "@/lib/store";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

/** GET /api/v1/countries — reference dictionary with program counts. */
export async function GET() {
  await dbReady;
  const stats = platformStats();
  const counts: Record<string, number> = {};
  for (const gr of db.grants) {
    if (gr.status !== "published") continue;
    for (const c of gr.countries) counts[c] = (counts[c] || 0) + 1;
  }
  return NextResponse.json({ countries: db.countries.map((c) => ({ ...c, programs: counts[c.code] || 0 })), totals: { programs: stats.programs } });
}
