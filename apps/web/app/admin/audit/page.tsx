import { db } from "@/lib/store";
import { DataTable } from "@/components/table";
import { EmptyState } from "@/components/ui";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  await dbReady;
  const rows = db.audit.map((a) => ({ id: a.id, at: a.at, actor: a.actor, action: a.action, target: a.target, details: a.details }));
  return (
    <div>
      <h1 className="text-xl font-bold text-ink mb-1">Audit Logs</h1>
      <p className="text-sm text-muted mb-4">Immutable trail of administrative actions: verification decisions, source toggles, agent changes, tenant creation, billing events.</p>
      {rows.length === 0 ? <EmptyState title="No audit events yet" sub="Administrative actions will be recorded here automatically." /> : (
        <DataTable
          columns={[
            { key: "at", label: "Time", format: "date" },
            { key: "actor", label: "Actor" },
            { key: "action", label: "Action", format: "code" },
            { key: "target", label: "Target", format: "code" },
            { key: "details", label: "Details" }
          ]}
          rows={rows}
        />
      )}
    </div>
  );
}
