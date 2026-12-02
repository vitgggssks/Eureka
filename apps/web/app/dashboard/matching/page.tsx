import { requireUser } from "@/lib/auth";
import { db, getOrgByUser } from "@/lib/store";
import { MatchingClient } from "@/components/matching-client";

export const dynamic = "force-dynamic";

export default async function MatchingPage() {
  const user = requireUser();;
  const org = getOrgByUser(user.id);
  return (
    <div>
      <h1 className="text-xl font-bold text-ink mb-1">AI Grant Matching</h1>
      <p className="text-sm text-muted mb-5">Rule-based eligibility engine: every program scored against your profile with full explanations. Semantic similarity (pgvector + LLM) is an upcoming enhancement layer.</p>
      <MatchingClient
        countries={db.countries}
        defaults={org ? { countryCode: org.countryCode, legalForm: org.legalForm, industries: org.industries, employees: org.employees, ageMonths: org.ageMonths } : {}}
      />
    </div>
  );
}
