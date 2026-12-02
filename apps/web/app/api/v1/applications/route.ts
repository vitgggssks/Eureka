import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { createApplication, db, listApplications } from "@/lib/store";
import { dbReady } from "@/lib/store";

export async function GET() {
  await dbReady;
  const user = getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const apps = listApplications(user.id).map((a) => ({ ...a, grant: db.grants.find((g) => g.id === a.grantId) || null }));
  return NextResponse.json({ applications: apps });
}

export async function POST(req: NextRequest) {
  await dbReady;
  const user = getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { grantId, notes } = await req.json().catch(() => ({}));
  const grant = db.grants.find((g) => g.id === grantId);
  if (!grant) return NextResponse.json({ error: "Unknown grant" }, { status: 404 });
  const app = createApplication(user.id, grant.id, "interested", String(notes || ""));
  return NextResponse.json({ application: { ...app, grant } }, { status: 201 });
}
