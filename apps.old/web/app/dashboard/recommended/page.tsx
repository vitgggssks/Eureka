import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db, getOrgByUser } from "@/lib/store";
import { matchGrants } from "@/lib/matching";
import { GrantCard } from "@/components/grant-card";
import { EmptyState } from "@/components/ui";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function RecommendedPage() {
  await dbReady;
  const user = requireUser();;
  const org = getOrgByUser(user.id);
  if (!org) {
    return <EmptyState title="Complete your organization profile first" sub="AI recommendations are computed from your country, legal form, industries and funding need." action={<Link className="btn btn-primary btn-sm" href="/dashboard/matching">Fill profile & match</Link>} />;
  }
  const matches = matchGrants({
    countryCode: org.countryCode, legalForm: org.legalForm, industries: org.industries,
    naceCodes: org.kvedCodes, employees: org.employees, ageMonths: org.ageMonths,
    annualTurnover: org.annualTurnover, targetGroups: org.targetGroups,
    fundingMin: null, fundingMax: null, currency: "EUR", coFinancingAvailable: true,
    countriesOfActivity: [org.countryCode], projectSummary: org.description
  }, 9);
  return (
    <div>
      <h1 className="text-xl font-bold text-ink mb-1">Recommended Grants</h1>
      <p className="text-sm text-muted mb-5">Computed for <strong>{org.name}</strong> — top scored, eligible-first. <Link className="link" href="/dashboard/matching">Tune parameters →</Link></p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {matches.slice(0, 6).map((m) => <GrantCard key={m.grant.id} grant={m.grant} categories={db.categories} />)}
      </div>
    </div>
  );
}
