import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { activeSubscription, getOrgByUser } from "@/lib/store";
import { dbReady } from "@/lib/store";

export async function GET() {
  await dbReady;
  const user = getUser();
  if (!user) return NextResponse.json({ user: null }, { status: 200 });
  const org = getOrgByUser(user.id);
  return NextResponse.json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role, isGuest: !!user.isGuest, createdAt: user.createdAt },
    organization: org ? { id: org.id, name: org.name, legalForm: org.legalForm, countryCode: org.countryCode } : null,
    subscription: activeSubscription(user.id) || null
  });
}
