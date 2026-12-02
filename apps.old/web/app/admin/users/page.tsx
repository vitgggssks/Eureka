import { db } from "@/lib/store";
import { DataTable } from "@/components/table";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  await dbReady;
  const users = db.users.map((u) => ({ id: u.id, email: u.email, name: u.name, role: u.role, createdAt: u.createdAt, verified: u.emailVerified, mfa: u.mfaEnabled }));
  const orgs = db.orgs.map((o) => ({ id: o.id, name: o.name, legalForm: o.legalForm, countryCode: o.countryCode, employees: o.employees }));
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-ink">Users Management</h1>
      <DataTable
        columns={[
          { key: "email", label: "Email" },
          { key: "name", label: "Name" },
          { key: "role", label: "Role", format: "badge" },
          { key: "createdAt", label: "Registered", format: "date" },
          { key: "verified", label: "Verified", format: "bool" },
          { key: "mfa", label: "MFA", format: "bool" }
        ]}
        rows={users}
      />
      <h1 className="text-xl font-bold text-ink">Organizations Management</h1>
      <DataTable
        columns={[
          { key: "name", label: "Organization" },
          { key: "legalForm", label: "Legal form" },
          { key: "countryCode", label: "Country" },
          { key: "employees", label: "Employees", format: "num" }
        ]}
        rows={orgs}
        empty="No organizations yet."
      />
    </div>
  );
}
