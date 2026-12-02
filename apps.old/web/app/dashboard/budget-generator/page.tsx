import { getGrant } from "@/lib/store";
import { BudgetClient } from "@/components/budget-client";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function BudgetPage({ searchParams }: { searchParams: { grant?: string } }) {
  await dbReady;
  const grant = searchParams.grant ? getGrant(searchParams.grant) : undefined;
  return (
    <div>
      <h1 className="text-xl font-bold text-ink mb-1">Budget Generator</h1>
      <p className="text-sm text-muted mb-5">
        Build a line-item budget with automatic category totals and co-financing calculation.
        {grant ? ` Pre-filled hints from: ${grant.title} (${grant.currency ?? "EUR"}).` : ""}
      </p>
      <BudgetClient currency={grant?.currency || "EUR"} initialGrantNeed={grant?.funding_max ?? 0} />
    </div>
  );
}
