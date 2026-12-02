import { Injectable, InternalServerErrorException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../common/prisma.service";

const PLAN_PRICES: Record<string, number> = { FREE: 0, STARTER: 5, PRO: 15, TEAM: 39, BUSINESS: 149, DONOR: 99 };

/** Payment abstraction layer. Real provider adapters plug in here;
 *  Stripe adapter activates when STRIPE_SECRET_KEY is configured. */
@Injectable()
export class BillingService {
  constructor(private prisma: PrismaService) {}

  plans() {
    return { plans: Object.entries(PLAN_PRICES).map(([code, price]) => ({ code, priceMonthly: code === "ENTERPRISE" ? -1 : price })) };
  }

  async subscribe(userId: string, planCode: string, billing: "monthly" | "yearly", promoCode?: string) {
    const price = PLAN_PRICES[planCode];
    if (price === undefined) throw new NotFoundException("Unknown plan");
    await this.prisma.subscription.updateMany({ where: { userId, status: { in: ["active", "trialing"] } }, data: { status: "canceled" } });
    const renews = new Date(Date.now() + (billing === "monthly" ? 30 : 365) * 86400000);
    const sub = await this.prisma.subscription.create({
      data: { userId, planCode, billing, status: price === 0 ? "active" : "trialing", renewsAt: renews, promoCode: promoCode || null }
    });
    if (price > 0) {
      if (!process.env.STRIPE_SECRET_KEY) {
        await this.prisma.payment.create({
          data: { userId, subscriptionId: sub.id, amount: BigInt(billing === "monthly" ? price : price * 12), status: "pending", description: `${planCode} — payment provider not configured` }
        });
        return { subscription: sub, checkoutUrl: null, note: "Payment provider not configured (STRIPE_SECRET_KEY). Subscription recorded as trialing; invoice pending." };
      }
      // Production: create Stripe Checkout Session here and return its URL.
      throw new InternalServerErrorException("Stripe adapter wiring point (see docs/DEPLOYMENT.md)");
    }
    return { subscription: sub, checkoutUrl: null, note: "Free plan active." };
  }

  async cancel(userId: string) {
    await this.prisma.subscription.updateMany({ where: { userId, status: { in: ["active", "trialing"] } }, data: { status: "canceled" } });
    return { ok: true };
  }
}
