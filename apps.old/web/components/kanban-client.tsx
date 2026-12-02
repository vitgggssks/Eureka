"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

interface App { id: string; grantId: string; status: string; notes: string; updatedAt: string; grant: { id: string; title: string; slug: string; deadline_at: string | null; is_rolling: boolean } | null; }
interface GrantOpt { id: string; title: string; }

const COLUMNS: Array<{ key: string; label: string }> = [
  { key: "interested", label: "Interested" },
  { key: "preparing", label: "Preparing" },
  { key: "documents_required", label: "Documents required" },
  { key: "ready_to_submit", label: "Ready to submit" },
  { key: "submitted", label: "Submitted" },
  { key: "under_review", label: "Under review" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "withdrawn", label: "Withdrawn" }
];

export function KanbanClient() {
  const [apps, setApps] = useState<App[]>([]);
  const [grants, setGrants] = useState<GrantOpt[]>([]);
  const [loading, setLoading] = useState(true);
  const [addGrant, setAddGrant] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  async function load() {
    const [a, g] = await Promise.all([
      fetch("/api/v1/applications").then((r) => r.json()),
      fetch("/api/v1/grants?limit=60&sort=deadline").then((r) => r.json())
    ]);
    setApps(a.applications || []);
    setGrants((g.items || []).map((x: { id: string; title: string }) => ({ id: x.id, title: x.title })));
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function move(id: string, status: string) {
    await fetch(`/api/v1/applications/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    load();
  }

  async function add() {
    if (!addGrant) return;
    await fetch("/api/v1/applications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ grantId: addGrant }) });
    setAddGrant(""); setShowAdd(false);
    load();
  }

  async function remove(id: string) {
    if (!window.confirm("Remove this application from the pipeline?")) return;
    await fetch(`/api/v1/applications/${id}`, { method: "DELETE" });
    load();
  }

  if (loading) return <div className="card card-pad text-sm text-muted">Loading pipeline…</div>;

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <button onClick={() => setShowAdd(!showAdd)} className="btn btn-primary btn-sm">＋ Track new application</button>
        {showAdd && (
          <span className="flex gap-2 items-center">
            <select value={addGrant} onChange={(e) => setAddGrant(e.target.value)} className="select !w-80">
              <option value="">Select a grant…</option>
              {grants.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
            </select>
            <button onClick={add} disabled={!addGrant} className="btn btn-outline btn-sm">Add</button>
          </span>
        )}
      </div>
      {apps.length === 0 && <div className="card card-pad text-sm text-muted text-center py-10">Pipeline is empty. Track your first application using the button above or “Track application” on any grant page.</div>}
      <div className="flex gap-3 overflow-x-auto pb-4">
        {COLUMNS.map((col) => {
          const cards = apps.filter((a) => a.status === col.key);
          return (
            <div key={col.key} className="w-64 shrink-0">
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-xs font-semibold text-muted uppercase tracking-wide">{col.label}</span>
                <span className="badge badge-muted">{cards.length}</span>
              </div>
              <div className="space-y-2">
                {cards.map((a) => (
                  <div key={a.id} className="card p-3 text-sm group relative">
                    {a.grant ? (
                      <Link href={`/grants/${a.grant.slug}`} className="font-medium text-ink hover:text-brand line-clamp-3">{a.grant.title}</Link>
                    ) : <span className="text-muted">(grant removed)</span>}
                    <div className="text-xs text-muted mt-1.5">
                      {a.grant?.is_rolling ? "Rolling" : a.grant?.deadline_at ? "DL " + a.grant.deadline_at : "No deadline"}
                    </div>
                    <div className="mt-2 flex items-center gap-1.5">
                      <select value={a.status} onChange={(e) => move(a.id, e.target.value)} className="select !py-1 !text-xs flex-1">
                        {COLUMNS.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
                      </select>
                      <button onClick={() => remove(a.id)} className="btn btn-ghost btn-sm !px-1.5 text-bad" title="Remove">✕</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted mt-2">Status changes are recorded in the application history (Application Tracker). Donor portals without an official submission API open in a new tab via the “Apply” button; submission confirmations are recorded in this pipeline.</p>
    </div>
  );
}
