import { db } from "@/lib/store";
import { DataTable } from "@/components/table";
import { EmptyState } from "@/components/ui";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function UpdatesHistoryPage() {
  await dbReady;
  const rows = db.versions.map((v) => {
    const g = db.grants.find((x) => x.id === v.grant_id);
    return { id: v.id, at: v.at, actor: v.actor, grant: g?.title || v.grant_id, change: v.change };
  });
  return (
    <div>
      <h1 className="text-xl font-bold text-ink mb-1">Grant Updates History</h1>
      <p className="text-sm text-muted mb-4">Full change journal (GrantVersions): every crawler re-crawl update and every moderator action is recorded — nothing changes silently.</p>
      {rows.length === 0 ? <EmptyState title="No recorded changes yet" sub="Run an ingestion crawl or moderate a record to see history entries." /> : (
        <DataTable
          columns={[
            { key: "at", label: "Time", format: "date" },
            { key: "grant", label: "Program" },
            { key: "actor", label: "Actor", format: "code" },
            { key: "change", label: "Change" }
          ]}
          rows={rows}
        />
      )}
    </div>
  );
}
