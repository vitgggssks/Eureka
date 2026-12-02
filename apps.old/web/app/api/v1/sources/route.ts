import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/store";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

/** GET /api/v1/sources — registered ingestion sources with health status. */
export async function GET() {
  await dbReady;
  return NextResponse.json({ sources: db.sources.map(({ ...s }) => s) });
}

/** POST /api/v1/sources — register a new source (admin only). */
export async function POST(req: NextRequest) {
  await dbReady;
  const { getSession } = await import("@/lib/auth");
  const session = getSession();
  if (!session || session.role !== "admin") return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const b = await req.json().catch(() => null);
  if (!b?.name || !b?.url || !b?.type) return NextResponse.json({ error: "name, url and type are required" }, { status: 400 });
  const src = {
    id: String(b.id || b.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")).slice(0, 40),
    name: String(b.name), url: String(b.url),
    type: ["api", "rss", "html", "pdf"].includes(b.type) ? b.type : "html",
    country: String(b.country || "*"), language: String(b.language || "en"),
    frequencyHours: Number(b.frequencyHours) || 24, enabled: false,
    requiresApiKey: !!b.requiresApiKey, apiKeyEnv: b.apiKeyEnv ? String(b.apiKeyEnv) : null,
    requiresVerification: true, lastRunAt: null, lastStatus: "never_run" as const,
    lastFound: 0, lastError: null,
    notes: String(b.notes || "Newly registered source — URL and selectors require admin verification before first crawl.")
  };
  db.sources.push(src);
  return NextResponse.json({ source: src }, { status: 201 });
}
