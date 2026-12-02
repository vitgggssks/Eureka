import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { APPLICATION_STATUSES, deleteApplication, moveApplication } from "@/lib/store";
import { ApplicationStatus } from "@/lib/types";
import { dbReady } from "@/lib/store";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  await dbReady;
  const user = getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { status, note } = await req.json().catch(() => ({}));
  if (!APPLICATION_STATUSES.includes(status as ApplicationStatus)) {
    return NextResponse.json({ error: "Invalid status", allowed: APPLICATION_STATUSES }, { status: 400 });
  }
  const app = moveApplication(user.id, params.id, status as ApplicationStatus, note);
  if (!app) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ application: app });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  await dbReady;
  const user = getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ok = deleteApplication(user.id, params.id);
  return NextResponse.json({ ok }, { status: ok ? 200 : 404 });
}
