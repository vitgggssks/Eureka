import { requireUser } from "@/lib/auth";
import { db, partnerGrants } from "@/lib/store";
import { DataTable } from "@/components/table";
import { CreateGrantForm } from "@/components/create-grant-form";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function PartnerGrantsPage() {
  await dbReady;
  const user = requireUser();;
  const mine = partnerGrants(user);
  const rows = mine.map((g) => ({
    id: g.id, title: g.title, status: g.status, verification_status: g.verification_status,
    deadline_at: g.deadline_at, slug: g.slug,
    funding_max: g.funding_max, currency: g.currency,
    url: g.slug
  }));
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-ink">Grant Programs — Manage</h1>
      <DataTable
        columns={[
          { key: "title", label: "Program" },
          { key: "status", label: "Status", format: "badge" },
          { key: "verification_status", label: "Verification", format: "badge" },
          { key: "deadline_at", label: "Deadline", format: "date" },
          { key: "funding_max", label: "Max funding", format: "money" },
          { key: "slug", label: "Preview", format: "link", hrefKey: "url" }
        ]}
        rows={rows}
        empty="No programs yet — create your first one below."
      />
      <CreateGrantForm categories={db.categories} />
    </div>
  );
}
