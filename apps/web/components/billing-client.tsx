"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plan } from "@/lib/types";

export function PlanSwitcher({ plans, currentPlan }: { plans: Plan[]; currentPlan: string }) {
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [promo, setPromo] = useState("");
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const router = useRouter();

  async function choose(code: string) {
    setBusy(code); setNote(null);
    try {
      const r = await fetch("/api/v1/billing/subscribe", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode: code, billing, promoCode: promo || undefined })
      });
      const d = await r.json();
      setNote(d.ok ? d.note : d.error);
      router.refresh();
    } finally { setBusy(""); }
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="flex rounded-lg border border-line overflow-hidden">
          <button onClick={() => setBilling("monthly")} className={`px-4 py-1.5 text-sm ${billing === "monthly" ? "bg-brand text-white" : "bg-surface text-muted"}`}>Monthly</button>
          <button onClick={() => setBilling("yearly")} className={`px-4 py-1.5 text-sm ${billing === "yearly" ? "bg-brand text-white" : "bg-surface text-muted"}`}>Annual −20%</button>
        </div>
        <input value={promo} onChange={(e) => setPromo(e.target.value)} className="input !w-44 !py-1.5 text-sm" placeholder="Promo code" />
      </div>
      {note && <div className="mb-4 text-sm text-ok bg-green-50 border border-green-200 rounded-lg p-3">{note}</div>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {plans.filter((p) => p.priceMonthly >= 0).map((p) => {
          const price = billing === "monthly" ? p.priceMonthly : Math.round(p.priceYearly / 12 * 100) / 100;
          const active = currentPlan === p.code;
          return (
            <div key={p.code} className={`card card-pad ${active ? "border-ok ring-1 ring-ok/30" : ""}`}>
              <div className="flex items-center justify-between mb-1">
                <div className="font-semibold text-ink">{p.name}</div>
                {active && <span className="badge badge-ok">current</span>}
              </div>
              <div><span className="text-2xl font-bold text-ink">${price}</span><span className="text-muted text-sm">/mo</span></div>
              <ul className="mt-3 space-y-1 text-xs text-muted flex-1">
                <li>⚡ {p.aiCredits < 0 ? "Unlimited" : p.aiCredits} AI credits/mo</li>
                <li>★ {p.savedLimit < 0 ? "Unlimited" : p.savedLimit} saved</li>
                {p.teamSeats > 1 && <li>👥 {p.teamSeats} seats</li>}
              </ul>
              <button onClick={() => choose(p.code)} disabled={busy === p.code || active} className={`btn btn-sm mt-4 w-full ${active ? "btn-outline" : "btn-primary"}`}>
                {busy === p.code ? "Processing…" : active ? "Active" : currentPlan === "FREE" && p.priceMonthly > 0 ? "Start trial" : "Switch plan"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CancelButton() {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function cancel() {
    if (!window.confirm("Cancel current subscription? It remains active until the end of the paid period.")) return;
    setBusy(true);
    await fetch("/api/v1/billing/cancel", { method: "POST" });
    setBusy(false);
    router.refresh();
  }
  return <button onClick={cancel} disabled={busy} className="btn btn-danger btn-sm">{busy ? "…" : "Cancel subscription"}</button>;
}
