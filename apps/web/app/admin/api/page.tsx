import { db } from "@/lib/store";
import { DataTable } from "@/components/table";

export const dynamic = "force-dynamic";

export default async function AdminApiPage() {
  const keys = db.apiKeys.map((k) => {
    const u = db.users.find((x) => x.id === k.userId);
    return { id: k.id, user: u?.email || k.userId, name: k.name, prefix: k.prefix, calls: k.calls, rateLimitPerMin: k.rateLimitPerMin, revoked: k.revoked };
  });
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-ink">API Management</h1>
      <div className="card card-pad text-sm text-muted">
        Public REST API: <code className="kbd">GET /api/v1/grants</code>, <code className="kbd">GET /api/v1/grants/search?q=…</code>,
        <code className="kbd"> GET /api/v1/countries</code>, <code className="kbd">GET /api/v1/categories</code>,
        <code className="kbd"> POST /api/v1/matching</code>, <code className="kbd">GET /api/v1/analytics</code>,
        <code className="kbd"> GET /api/v1/sources</code>. Docs: <code className="kbd">docs/API.md</code>.
        Rate limits: 60 req/min per key, in-memory sliding window (Redis-backed limiter in production).
      </div>
      <DataTable
        columns={[
          { key: "user", label: "Owner" }, { key: "name", label: "Key" }, { key: "prefix", label: "Prefix", format: "code" },
          { key: "calls", label: "Calls", format: "num" }, { key: "rateLimitPerMin", label: "Limit/min", format: "num" },
          { key: "revoked", label: "Revoked", format: "bool" }
        ]}
        rows={keys} empty="No API keys issued yet."
      />
    </div>
  );
}
