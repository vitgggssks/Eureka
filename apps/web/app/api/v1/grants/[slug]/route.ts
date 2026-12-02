import { NextRequest, NextResponse } from "next/server";
import { getGrant } from "@/lib/store";
import { dbReady } from "@/lib/store";

/** GET /api/v1/grants/{slug} */
export async function GET(_req: NextRequest, { params }: { params: { slug: string } }) {
  await dbReady;
  const grant = getGrant(params.slug);
  if (!grant) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(grant);
}
