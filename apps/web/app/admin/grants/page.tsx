import { db } from "@/lib/store";
import { DataTable } from "@/components/table";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminGrantsPage() {
  await dbReady;
  const rows = db.grants.map((g) => ({
    id: g.id, title: g.title, status: g.status, verification_status: g.verification_status,
    grant_type: g.grant_type, source_id: g.source_id, is_demo: g.is_demo,
    deadline_at: g.deadline_at, slug: g.slug, url: `/grants/${g.slug}`
  }));
  return (
    <div>
      <h1 className="text-xl font-bold text-ink mb-1">Grant Database</h1>
      <p className="text-sm text-muted mb-4">{db.grants.length} records. Actions (verify/close/reject) live in the Verification Queue; history in Updates.</p>
      <DataTable
        columns={[
          { key: "title", label: "Program" },
          { key: "grant_type", label: "Type" },
          { key: "status", label: "Status", format: "badge" },
          { key: "verification_status", label: "Verification", format: "badge" },
          { key: "source_id", label: "Source", format: "code" },
          { key: "is_demo", label: "Demo", format: "bool" },
          { key: "deadline_at", label: "Deadline", format: "date" },
          { key: "slug", label: "Open", format: "link", hrefKey: "url" }
        ]}
        rows={rows}
      />
    </div>
  );
}
