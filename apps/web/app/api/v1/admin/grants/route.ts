import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db, isActiveApplyable, dbReady } from "@/lib/store";

/** GET /api/v1/admin/grants?q=&source=&status=&active=1&page=1&limit=25
 *  Admin-only listing of all ingested grant records with search & filters. */
export async function GET(req: NextRequest) {
  await dbReady;
  const session = getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin role required" }, { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") || "").trim().toLowerCase();
  const source = sp.get("source") || "";
  const status = sp.get("status") || "";
  const activeOnly = sp.get("active") === "1";
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(sp.get("limit") || "25", 10)));

  let list = [...db.grants];

  if (q) {
    list = list.filter((g) =>
      [g.title, g.summary, g.source_id, g.source_url, g.application_url, g.full_description]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }
  if (source) {
    list = list.filter((g) => g.source_id === source);
  }
  if (status) {
    list = list.filter((g) => g.status === status);
  }
  if (activeOnly) {
    list = list.filter((g) => isActiveApplyable(g));
  }

  const total = list.length;
  const start = (page - 1) * limit;
  const items = list.slice(start, start + limit);

  return NextResponse.json({ grants: items, total, page, limit, pages: Math.ceil(total / limit) });
}
