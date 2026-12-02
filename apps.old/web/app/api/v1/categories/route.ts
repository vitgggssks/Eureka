import { NextResponse } from "next/server";
import { db } from "@/lib/store";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

/** GET /api/v1/grants/categories (also served under /api/v1/categories) */
export async function GET() {
  await dbReady;
  const counts: Record<string, number> = {};
  for (const gr of db.grants) {
    if (gr.status !== "published") continue;
    for (const c of gr.categories) counts[c] = (counts[c] || 0) + 1;
  }
  return NextResponse.json({ categories: db.categories.map((c) => ({ ...c, programs: counts[c.slug] || 0 })) });
}
