import { db } from "@/lib/store";
import { DataTable } from "@/components/table";
import { Stat } from "@/components/ui";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminBillingPage() {
  await dbReady;
  const subs = db.subscriptions.map((s) => {
    const u = db.users.find((x) => x.id === s.userId);
    return { id: s.id, user: u?.email || s.userId, planCode: s.planCode, billing: s.billing, status: s.status, renewsAt: s.renewsAt };
  });
  const pays = db.payments.map((p) => {
    const u = db.users.find((x) => x.id === p.userId);
    return { id: p.id, user: u?.email || p.userId, amount: p.amount, currency: p.currency, status: p.status, description: p.description, createdAt: p.createdAt };
  });
  const mrr = db.subscriptions.filter((s) => s.status === "active" || s.status === "trialing")
    .reduce((a, s) => a + (db.plans.find((p) => p.code === s.planCode)?.priceMonthly || 0), 0);
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-ink">Subscription Management & Payments</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat value={subs.filter((s) => s.status === "active").length} label="Active subscriptions" />
        <Stat value={subs.filter((s) => s.status === "trialing").length} label="Trialing (awaiting payment provider)" />
        <Stat value={`$${mrr}`} label="Nominal MRR" hint="From recorded plans, excl. pending invoices" />
      </div>
      <DataTable
        columns={[
          { key: "user", label: "User" }, { key: "planCode", label: "Plan" }, { key: "billing", label: "Billing" },
          { key: "status", label: "Status", format: "badge" }, { key: "renewsAt", label: "Renews", format: "date" }
        ]}
        rows={subs} empty="No subscriptions yet."
      />
      <DataTable
        columns={[
          { key: "createdAt", label: "Date", format: "date" }, { key: "user", label: "User" },
          { key: "description", label: "Item" }, { key: "amount", label: "Amount", format: "money" },
          { key: "status", label: "Status", format: "badge" }
        ]}
        rows={pays} empty="No payments yet."
      />
    </div>
  );
}
