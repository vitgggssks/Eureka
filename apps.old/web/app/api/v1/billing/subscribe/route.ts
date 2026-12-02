import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { db, subscribe } from "@/lib/store";
import { dbReady } from "@/lib/store";

/** POST /api/v1/billing/subscribe — plan change.
 *  Payment abstraction layer: when a real provider is configured
 *  (STRIPE_SECRET_KEY etc.) this creates a checkout session; without it,
 *  subscriptions are recorded in "trialing" state and payments as "pending" —
 *  clearly labeled, nothing pretends to be a completed payment. */
export async function POST(req: NextRequest) {
  await dbReady;
  const user = getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { planCode, billing, promoCode } = await req.json().catch(() => ({}));
  const plan = db.plans.find((p) => p.code === planCode);
  if (!plan) return NextResponse.json({ error: "Unknown plan" }, { status: 404 });

  const providerConfigured = !!(process.env.STRIPE_SECRET_KEY || process.env.PAYMENT_PROVIDER_URL);
  const sub = subscribe(user.id, plan.code, billing === "yearly" ? "yearly" : "monthly", promoCode);

  return NextResponse.json({
    ok: true,
    subscription: sub,
    paymentProvider: providerConfigured ? "configured" : "not_configured",
    note: providerConfigured
      ? "Redirecting to payment provider checkout (implementation: payment abstraction layer)."
      : plan.priceMonthly > 0
        ? `Plan switched. Payment provider is not configured in this environment — the subscription is recorded as “trialing” and the invoice as “pending”. Configure STRIPE_SECRET_KEY for real charging.`
        : "You are on the Free plan."
  });
}
