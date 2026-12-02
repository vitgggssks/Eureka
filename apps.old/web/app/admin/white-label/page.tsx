import { db } from "@/lib/store";
import { DataTable } from "@/components/table";
import { TenantForm } from "@/components/tenant-form";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function WhiteLabelPage() {
  await dbReady;
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-ink mb-1">White Label Management</h1>
      <p className="text-sm text-muted">Branded portals for B2B clients: their domain, colors and logo, isolated catalog, users and analytics. Tenant isolation is enforced at the data layer (tenant_id scoping in Postgres schema).</p>
      <DataTable
        columns={[
          { key: "name", label: "Tenant" },
          { key: "domain", label: "Domain", format: "code" },
          { key: "ownerEmail", label: "Owner" },
          { key: "primaryColor", label: "Color", format: "code" },
          { key: "status", label: "Status", format: "badge" },
          { key: "createdAt", label: "Created", format: "date" }
        ]}
        rows={db.tenants}
        empty="No tenants yet."
      />
      <TenantForm />
    </div>
  );
}
