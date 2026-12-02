import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { activeSubscription, db } from "@/lib/store";
import { DataTable } from "@/components/table";
import { PlanSwitcher, CancelButton } from "@/components/billing-client";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  await dbReady;
  const user = requireUser();;
  const sub = activeSubscription(user.id);
  const payments = db.payments.filter((p) => p.userId === user.id);
  const plan = (sub ? db.plans.find((p) => p.code === sub.planCode) : undefined) || db.plans.find((p) => p.code === "FREE")!;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-ink mb-1">Subscription & Billing</h1>
        <p className="text-sm text-muted">Current plan: <strong>{plan.name}</strong>{sub ? ` · ${sub.billing} billing · renews ${sub.renewsAt} · status ${sub.status}` : " · free forever"}.</p>
      </div>

      {sub && sub.planCode !== "FREE" && (
        <div className="card card-pad flex items-center justify-between flex-wrap gap-3">
          <div className="text-sm text-muted">Automatic renewal is on. You can cancel any time — access stays until period end.</div>
          <CancelButton />
        </div>
      )}

      <PlanSwitcher plans={db.plans} currentPlan={sub?.planCode || "FREE"} />

      <section>
        <div className="panel-title mb-2">Payment history</div>
        <DataTable
          columns={[
            { key: "createdAt", label: "Date", format: "date" },
            { key: "description", label: "Description" },
            { key: "amount", label: "Amount", format: "money" },
            { key: "method", label: "Method" },
            { key: "status", label: "Status", format: "badge" }
          ]}
          rows={payments}
          empty="No payments yet."
        />
        <p className="text-xs text-muted mt-2">Payments marked “pending” with a test-method note are demo checkouts — a payment provider (Stripe adapter) is not configured in this environment. Need Enterprise? <Link className="link" href="/contact?subject=Enterprise">Contact sales</Link>.</p>
      </section>
    </div>
  );
}
