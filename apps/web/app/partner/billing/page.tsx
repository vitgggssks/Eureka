import { db } from "@/lib/store";
import { requireUser } from "@/lib/auth";
import { DataTable } from "@/components/table";
import { Stat } from "@/components/ui";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function PartnerBillingPage() {
  await dbReady;
  const user = requireUser();;
  const donorPlan = db.plans.find((p) => p.code === "DONOR")!;
  const payments = db.payments.filter((p) => p.userId === user.id);
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-ink">Billing — Donor plan</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat value={`$${donorPlan.priceMonthly}`} label="DONOR plan / month" hint={donorPlan.features.slice(0, 2).join(" · ")} />
        <Stat value={db.apiKeys.filter((k) => k.userId === user.id && !k.revoked).reduce((a, k) => a + k.calls, 0)} label="API calls this period" />
        <Stat value={payments.length} label="Invoices" />
      </div>
      <DataTable
        columns={[
          { key: "createdAt", label: "Date", format: "date" },
          { key: "description", label: "Description" },
          { key: "amount", label: "Amount", format: "money" },
          { key: "status", label: "Status", format: "badge" }
        ]}
        rows={payments}
        empty="No invoices yet."
      />
      <p className="text-xs text-muted">Checkout requires a configured payment provider (Stripe adapter). Until configured, invoices show “pending” — nothing pretends to be charged.</p>
    </div>
  );
}
