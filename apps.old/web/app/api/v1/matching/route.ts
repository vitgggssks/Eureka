import { NextRequest, NextResponse } from "next/server";
import { matchGrants } from "@/lib/matching";
import { OrgProfileInput } from "@/lib/types";
import { upsertOrg } from "@/lib/store";
import { getUser } from "@/lib/auth";
import { dbReady } from "@/lib/store";

/** POST /api/v1/matching — org profile → scored grant matches.
 *  If the caller is authenticated, the profile is saved to their account. */
export async function POST(req: NextRequest) {
  await dbReady;
  const body = await req.json().catch(() => null);
  if (!body || typeof body.countryCode !== "string") {
    return NextResponse.json({ error: "countryCode and profile fields are required" }, { status: 400 });
  }
  const profile: OrgProfileInput = {
    countryCode: body.countryCode,
    legalForm: body.legalForm || "SME",
    industries: body.industries || [],
    naceCodes: body.naceCodes || [],
    employees: body.employees ?? null,
    ageMonths: body.ageMonths ?? null,
    annualTurnover: body.annualTurnover ?? null,
    targetGroups: body.targetGroups || [],
    fundingMin: body.fundingMin ?? null,
    fundingMax: body.fundingMax ?? null,
    currency: body.currency || "EUR",
    coFinancingAvailable: !!body.coFinancingAvailable,
    countriesOfActivity: body.countriesOfActivity || [],
    projectSummary: body.projectSummary || ""
  };
  const user = getUser();
  if (user) upsertOrg(user.id, {
    countryCode: profile.countryCode, legalForm: profile.legalForm, industries: profile.industries,
    naceCodes: profile.naceCodes, employees: profile.employees, ageMonths: profile.ageMonths,
    annualTurnover: profile.annualTurnover, targetGroups: profile.targetGroups, description: profile.projectSummary
  });
  const results = matchGrants(profile, 12);
  return NextResponse.json({
    engine: "hybrid v2: eligibility rules (60%) + semantic fit TF-IDF cosine (40%; pgvector + embeddings in production)",
    matches: results
  });
}
