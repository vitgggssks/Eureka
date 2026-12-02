import { NextRequest, NextResponse } from "next/server";
import { IngestInput, ingestGrants } from "@/lib/store";
import { dbReady } from "@/lib/store";

/**
 * POST /api/v1/ingest — ingestion pipeline endpoint.
 * Auth: `Authorization: Bearer <INGESTION_TOKEN>` (env).
 * Accepts normalized grant batches from workers/ingestion adapters.
 * Records land as status=draft, verification=pending — nothing is
 * auto-published without admin verification.
 */
export async function POST(req: NextRequest) {
  await dbReady;
  const token = process.env.INGESTION_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "Ingestion is not configured on this instance. Set INGESTION_TOKEN to enable." }, { status: 501 });
  }
  const auth = req.headers.get("authorization") || "";
  if (auth !== `Bearer ${token}`) {
    return NextResponse.json({ error: "Invalid ingestion token" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.items) || !body.source_id) {
    return NextResponse.json({ error: "Expected { source_id, items: [...] }" }, { status: 400 });
  }
  const result = ingestGrants(body.items as IngestInput[], String(body.source_id));
  return NextResponse.json({ ok: true, ...result });
}
