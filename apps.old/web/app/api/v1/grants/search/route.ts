import { NextRequest, NextResponse } from "next/server";
import { parseNaturalQuery } from "@/lib/nlSearch";
import { searchGrants } from "@/lib/store";
import { dbReady } from "@/lib/store";

/** GET /api/v1/grants/search?q=<natural language> */
export async function GET(req: NextRequest) {
  await dbReady;
  const q = req.nextUrl.searchParams.get("q") || "";
  if (!q.trim()) return NextResponse.json({ error: "Query parameter q is required" }, { status: 400 });
  const parsed = parseNaturalQuery(q);
  const res = searchGrants({ ...parsed.filters, limit: 20 });
  return NextResponse.json({
    interpretation: parsed.interpretation,
    confidence: parsed.confidence,
    total: res.total,
    items: res.items
  });
}
