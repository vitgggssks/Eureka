import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { createPartnerGrant, partnerGrants } from "@/lib/store";
import { dbReady } from "@/lib/store";

/** Partner (B2B) — create and manage grant programs.
 *  New programs enter status=draft / verification=pending and appear
 *  in the admin Verification Queue. Nothing is auto-published. */
export async function GET() {
  await dbReady;
  const user = getUser();
  if (!user || (user.role !== "partner" && user.role !== "admin")) {
    return NextResponse.json({ error: "Partner role required" }, { status: 403 });
  }
  return NextResponse.json({ grants: partnerGrants(user) });
}

export async function POST(req: NextRequest) {
  await dbReady;
  const user = getUser();
  if (!user || (user.role !== "partner" && user.role !== "admin")) {
    return NextResponse.json({ error: "Partner role required" }, { status: 403 });
  }
  const b = await req.json().catch(() => null);
  if (!b?.title || !b?.countries?.length) {
    return NextResponse.json({ error: "title and countries are required" }, { status: 400 });
  }
  const grant = createPartnerGrant(user, b);
  return NextResponse.json({ grant, note: "Program saved as draft with verification=pending. It becomes public after admin verification." }, { status: 201 });
}
