"use client";
import { useState } from "react";

interface KeyRow { id: string; name: string; prefix: string; createdAt: string; revoked: boolean; rateLimitPerMin: number; calls: number; }

export function ApiKeysPanel({ initialKeys }: { initialKeys: KeyRow[] }) {
  const [keys, setKeys] = useState(initialKeys);
  const [name, setName] = useState("");
  const [secret, setSecret] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function create() {
    setBusy(true);
    try {
      const r = await fetch("/api/v1/apikeys", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
      const d = await r.json();
      if (r.ok) {
        setSecret(d.secret);
        setKeys((prev) => [{ id: d.key.id, name: d.key.name, prefix: d.key.prefix, createdAt: d.key.createdAt, revoked: false, rateLimitPerMin: d.key.rateLimitPerMin, calls: 0 }, ...prev]);
        setName("");
      }
    } finally { setBusy(false); }
  }

  async function revoke(id: string) {
    if (!window.confirm("Revoke this key? API calls with it will start failing immediately.")) return;
    await fetch(`/api/v1/apikeys?id=${id}`, { method: "DELETE" });
    setKeys((prev) => prev.map((k) => (k.id === id ? { ...k, revoked: true } : k)));
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold text-ink mb-1">API Management</h1>
        <p className="text-sm text-muted">Keys authenticate calls to <code className="kbd">/api/v1/*</code> with header <code className="kbd">Authorization: Bearer gw_live_…</code>. Rate limit: 60 req/min per key with usage tracking; billing for API volumes on BUSINESS/DONOR plans.</p>
      </div>

      <div className="card card-pad flex gap-2 items-end flex-wrap">
        <div className="flex-1 min-w-48"><label className="label">Key name</label><input value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="Production integration" /></div>
        <button onClick={create} disabled={busy} className="btn btn-primary">{busy ? "…" : "Create key"}</button>
      </div>

      {secret && (
        <div className="card card-pad bg-green-50 border-green-200 text-sm">
          <div className="font-semibold text-ok mb-1">Key created — copy it now, it is shown only once:</div>
          <div className="flex items-center gap-2">
            <code className="kbd text-xs break-all">{secret}</code>
            <button onClick={() => { navigator.clipboard.writeText(secret); setCopied(true); setTimeout(() => setCopied(false), 1200); }} className="btn btn-outline btn-sm shrink-0">{copied ? "✓" : "Copy"}</button>
          </div>
        </div>
      )}

      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Name</th><th>Prefix</th><th>Created</th><th>Rate limit</th><th>Calls</th><th>Status</th><th /></tr></thead>
          <tbody>
            {keys.length === 0 && <tr><td colSpan={7} className="text-center text-muted py-8">No keys yet.</td></tr>}
            {keys.map((k) => (
              <tr key={k.id}>
                <td className="font-medium text-ink">{k.name}</td>
                <td><code className="kbd">{k.prefix}…</code></td>
                <td>{k.createdAt.slice(0, 10)}</td>
                <td>{k.rateLimitPerMin}/min</td>
                <td>{k.calls}</td>
                <td>{k.revoked ? <span className="badge badge-bad">revoked</span> : <span className="badge badge-ok">active</span>}</td>
                <td>{!k.revoked && <button onClick={() => revoke(k.id)} className="btn btn-danger btn-sm">Revoke</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
