import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getOrgByUser } from "@/lib/store";
import { DataTable } from "@/components/table";
import { EmptyState } from "@/components/ui";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function OrgsPage() {
  await dbReady;
  const user = requireUser();;
  const org = getOrgByUser(user.id);
  return (
    <div>
      <h1 className="text-xl font-bold text-ink mb-1">My Organizations</h1>
      <p className="text-sm text-muted mb-5">The organization profile powers AI matching. Keep industries, NACE/KVED and size current.</p>
      {!org ? (
        <EmptyState title="No organization profile yet" sub="Create it while running AI Grant Matching — the profile is saved automatically." action={<Link className="btn btn-primary btn-sm" href="/dashboard/matching">Start matching</Link>} />
      ) : (
        <DataTable
          columns={[
            { key: "name", label: "Organization" },
            { key: "legalForm", label: "Legal form" },
            { key: "countryCode", label: "Country" },
            { key: "employees", label: "Employees", format: "num" },
            { key: "industries", label: "Industries" }
          ]}
          rows={[{ ...org, industries: org.industries.join(", ") }]}
        />
      )}
    </div>
  );
}
