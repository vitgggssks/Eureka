import { db } from "@/lib/store";
import { Stat } from "@/components/ui";
import { DataTable } from "@/components/table";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function MonitoringPage() {
  await dbReady;
  const uptime = Math.floor(process.uptime());
  const mem = process.memoryUsage();
  const healthy = db.sources.filter((s) => s.enabled && s.lastStatus !== "error").length;
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-ink">System Monitoring</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat value={`${Math.floor(uptime / 60)}m ${uptime % 60}s`} label="Web instance uptime" hint="Per-process (demo mode)" />
        <Stat value={`${Math.round(mem.heapUsed / 1048576)} MB`} label="Heap used" hint={`${Math.round(mem.rss / 1048576)} MB RSS`} />
        <Stat value={db.sources.length} label="Sources registered" hint={`${healthy} enabled & healthy`} />
        <Stat value={db.audit.length} label="Audit entries (rolling)" />
      </div>
      <div className="card card-pad text-sm text-muted">
        <div className="panel-title mb-2 text-ink">Production monitoring stack</div>
        Prometheus + Grafana scrape the API <code className="kbd">/metrics</code> endpoint (NestJS instrumented); crawler runs and source health are tracked per source in the Sources table; alerts route to the on-call channel via webhook.
      </div>
      <div className="panel-title">Contact messages (from /contact form)</div>
      <DataTable
        columns={[
          { key: "createdAt", label: "Received", format: "date" },
          { key: "name", label: "Name" },
          { key: "email", label: "Email" },
          { key: "subject", label: "Subject" },
          { key: "message", label: "Message" }
        ]}
        rows={db.messages}
        empty="No messages yet."
      />
    </div>
  );
}
