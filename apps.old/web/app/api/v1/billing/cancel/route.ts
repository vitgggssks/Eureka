import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { cancelSubscription } from "@/lib/store";
import { dbReady } from "@/lib/store";

export async function POST() {
  await dbReady;
  const user = getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  cancelSubscription(user.id);
  return NextResponse.json({ ok: true, note: "Subscription canceled. Access continues until the end of the paid period." });
}
