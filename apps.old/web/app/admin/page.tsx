import Link from "next/link";
import { db, platformStats } from "@/lib/store";
import { Stat, SectionTitle } from "@/components/ui";
import { DataTable } from "@/components/table";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  await dbReady;
  const s = platformStats();
  const pending = db.grants.filter((g) => g.verification_status === "pending");
  const errors = db.sources.filter((x) => x.lastError);
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-ink">Global Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat value={s.programs} label="Programs in index" hint={`${s.realRecords} real · ${s.demoRecords} demo`} />
        <Stat value={s.countries} label="Countries covered" />
        <Stat value={pending.length} label="Pending verification" hint={<Link className="link" href="/admin/verification">open queue →</Link> as unknown as string} />
        <Stat value={db.users.length} label="Users" hint={`${db.users.filter((u) => u.role === "partner").length} partners · ${db.users.filter((u) => u.role === "admin").length} admins`} />
      </div>
      {errors.length > 0 && (
        <div className="card card-pad border-amber-300 bg-amber-50 text-sm text-amber-800">
          <strong>Source alerts:</strong> {errors.map((e) => `${e.name} — ${e.lastError}`).join(" · ")}
          <Link className="link ml-2" href="/admin/sources">manage sources</Link>
        </div>
      )}
      <section>
        <SectionTitle title="Pipeline by grant type" sub="Distribution of indexed programs across the five supported funding types." />
        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-5">
          {Object.entries(s.byType).map(([t, n]) => (
            <Stat key={t} value={n} label={t} />
          ))}
        </div>
      </section>
      <section>
        <SectionTitle title="Ingestion sources health" action={<Link className="btn btn-outline btn-sm" href="/admin/sources">All sources</Link>} />
        <DataTable
          columns={[
            { key: "name", label: "Source" },
            { key: "lastStatus", label: "Status", format: "badge" },
            { key: "lastRunAt", label: "Last run", format: "date" },
            { key: "lastFound", label: "Found", format: "num" }
          ]}
          rows={db.sources}
          empty="No sources registered."
        />
      </section>
      <section>
        <SectionTitle title="Recent audit events" action={<Link className="btn btn-ghost btn-sm" href="/admin/audit">Full log →</Link>} />
        <DataTable
          columns={[
            { key: "at", label: "Time", format: "date" },
            { key: "actor", label: "Actor" },
            { key: "action", label: "Action", format: "code" },
            { key: "details", label: "Details" }
          ]}
          rows={db.audit.slice(0, 8)}
          empty="No audit events yet — actions will appear here."
        />
      </section>
    </div>
  );
}
