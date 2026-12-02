import Link from "next/link";
import { db } from "@/lib/store";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pricing" };

export default async function PricingPage() {
  await dbReady;
  return (
    <div className="shell py-10">
      <h1 className="h-section">Plans & Pricing</h1>
      <div className="card card-pad bg-brand-soft border-blue-200 mb-6 text-sm">
        <strong>🎓 Basic demo mode is free — forever, and without registration.</strong> Catalog search, AI Grant Matching, saved grants, application tracker, AI Grant Writer and the budget generator are available instantly in free demo mode. Paid plans add team seats, higher limits, B2B API and white label.
      </div>
      <p className="sub-section mb-8">Monthly or annual billing. Free trial on paid plans, promo codes at checkout, upgrade/downgrade any time. Enterprise pricing is custom.</p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {db.plans.filter((p) => p.priceMonthly >= 0).map((p) => (
          <div key={p.code} className={`card card-pad flex flex-col ${p.code === "PRO" ? "border-brand ring-2 ring-brand/20" : ""}`}>
            {p.code === "PRO" && <span className="badge badge-brand mb-2 self-start">Most popular</span>}
            <div className="font-semibold text-ink">{p.name}</div>
            <div className="mt-2"><span className="text-3xl font-bold text-ink">${p.priceMonthly}</span><span className="text-muted text-sm">/mo</span></div>
            <div className="text-xs text-muted mt-1">${p.priceYearly} billed annually</div>
            <ul className="mt-4 space-y-1.5 text-sm text-muted flex-1">
              <li>⚡ {p.aiCredits < 0 ? "Unlimited" : p.aiCredits} AI credits/mo</li>
              <li>★ {p.savedLimit < 0 ? "Unlimited" : p.savedLimit} saved grants</li>
              {p.teamSeats > 1 && <li>👥 {p.teamSeats} seats</li>}
              {p.features.map((f) => <li key={f}>✓ {f}</li>)}
            </ul>
            <Link href={`/register?plan=${p.code}`} className={`btn mt-5 ${p.code === "PRO" ? "btn-primary" : "btn-outline"}`}>
              {p.priceMonthly === 0 ? "Start free" : "Choose " + p.name}
            </Link>
          </div>
        ))}
        <div className="card card-pad bg-brand-soft border-blue-200">
          <div className="font-semibold text-ink">Enterprise & White Label</div>
          <div className="mt-2 text-2xl font-bold text-ink">Custom</div>
          <ul className="mt-4 space-y-1.5 text-sm text-muted">
            <li>✓ White label portal on your domain</li>
            <li>✓ Unlimited seats & AI credits</li>
            <li>✓ Custom source onboarding</li>
            <li>✓ SLA & dedicated manager</li>
          </ul>
          <Link href="/contact?subject=Enterprise" className="btn btn-primary mt-5">Contact sales</Link>
        </div>
      </div>
      <p className="text-xs text-muted mt-6">Checkout runs through a payment abstraction layer (Stripe adapter included; provider not configured in this demo environment — subscriptions are recorded with status “trialing” and payments as “pending”).</p>
    </div>
  );
}
