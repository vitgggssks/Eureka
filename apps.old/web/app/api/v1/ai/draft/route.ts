import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { db, getGrant, getOrgByUser } from "@/lib/store";
import { generateDraft } from "@/lib/aiWriter";
import { dbReady } from "@/lib/store";

/** POST /api/v1/ai/draft — deterministic, editable grant application draft.
 *  No fabricated facts: unknown values become [PLACEHOLDER] markers. */
export async function POST(req: NextRequest) {
  await dbReady;
  const user = getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => null);
  const grant = b?.grantId ? getGrant(String(b.grantId)) : undefined;
  if (!grant) return NextResponse.json({ error: "Unknown grantId" }, { status: 404 });
  const org = getOrgByUser(user.id);
  const sections = generateDraft(grant, org, {
    projectTitle: String(b?.projectTitle || ""),
    location: String(b?.location || ""),
    durationMonths: Number(b?.durationMonths) || 12,
    problemStatement: String(b?.problemStatement || ""),
    objectives: String(b?.objectives || ""),
    activities: String(b?.activities || ""),
    expectedResults: String(b?.expectedResults || ""),
    targetGroups: String(b?.targetGroups || ""),
    partners: String(b?.partners || "")
  });
  return NextResponse.json({ grant: { id: grant.id, title: grant.title }, sections, note: "Draft contains placeholders for all facts not provided by you or the grant record." });
}
