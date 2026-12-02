import { requireUser } from "@/lib/auth";
import { DataTable } from "@/components/table";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  await dbReady;
  const u = requireUser();;
  const rows = [
    { id: 1, key: "Name", value: u.name },
    { id: 2, key: "Email", value: u.email },
    { id: 3, key: "Role", value: u.role },
    { id: 4, key: "Registered", value: u.createdAt.slice(0, 10) },
    { id: 5, key: "Email verified", value: u.emailVerified ? "yes" : "no" },
    { id: 6, key: "MFA", value: u.mfaEnabled ? "enabled" : "not enabled (recommended)" }
  ];
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-xl font-bold text-ink">My Profile</h1>
      <DataTable columns={[{ key: "key", label: "Field" }, { key: "value", label: "Value" }]} rows={rows} />
      <p className="text-xs text-muted">MFA (TOTP) and email verification flows are implemented at the API layer (apps/api, Phase 2 security hardening).</p>
    </div>
  );
}
