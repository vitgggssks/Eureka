import { requireUser } from "@/lib/auth";
import { db, getOrgByUser } from "@/lib/store";
import { MatchingClient } from "@/components/matching-client";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function MatchingPage() {
  await dbReady;
  const user = requireUser();;
  const org = getOrgByUser(user.id);
  return (
    <div>
      <h1 className="text-xl font-bold text-ink mb-1">AI Grant Matching</h1>
      <p className="text-sm text-muted mb-5">Hybrid scoring: <strong>deterministic eligibility rules (60%)</strong> + <strong>semantic fit (40%)</strong> between your profile and program texts. Every score is explainable — met/unmet criteria, reasons, recommendations.</p>
      <MatchingClient
        countries={db.countries}
        defaults={org ? { countryCode: org.countryCode, legalForm: org.legalForm, industries: org.industries, employees: org.employees, ageMonths: org.ageMonths } : {}}
      />
    </div>
  );
}
