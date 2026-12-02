import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { db, listSaved, toggleSaved } from "@/lib/store";
import { dbReady } from "@/lib/store";

export async function GET() {
  await dbReady;
  const user = getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const saved = listSaved(user.id).map((s) => ({ ...s, grant: db.grants.find((g) => g.id === s.grantId) || null }));
  return NextResponse.json({ saved });
}

export async function POST(req: NextRequest) {
  await dbReady;
  const user = getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { grantId } = await req.json().catch(() => ({}));
  if (!grantId) return NextResponse.json({ error: "grantId required" }, { status: 400 });
  const saved = toggleSaved(user.id, String(grantId));
  return NextResponse.json({ saved });
}
