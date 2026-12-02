import Link from "next/link";
import { db, closingSoon, recentGrants, searchGrants } from "@/lib/store";
import { GrantCard } from "@/components/grant-card";
import { SectionTitle, EmptyState } from "@/components/ui";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Funding Opportunities" };

export default async function OpportunitiesPage() {
  await dbReady;
  const rolling = searchGrants({ rolling: true, limit: 6 });
  const soon = closingSoon(6);
  const recent = recentGrants(6);
  return (
    <div className="shell py-10">
      <h1 className="h-section">Funding Opportunities</h1>
      <p className="sub-section mb-8">Three live views of the catalog: rolling intakes, deadlines closing soon, and newly indexed programs.</p>

      <SectionTitle title="Rolling intake — apply anytime" sub="Programs without a fixed deadline window." />
      {rolling.items.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 mb-10">
          {rolling.items.map((gr) => <GrantCard key={gr.id} grant={gr} categories={db.categories} />)}
        </div>
      ) : <div className="mb-10"><EmptyState title="No rolling programs indexed yet" /></div>}

      <SectionTitle title="Closing soon" sub="Sorted by nearest deadline across all countries." action={<Link className="btn btn-outline btn-sm" href="/grants?sort=deadline&open=1">See all</Link>} />
      {soon.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 mb-10">
          {soon.map((gr) => <GrantCard key={gr.id} grant={gr} categories={db.categories} />)}
        </div>
      ) : <div className="mb-10"><EmptyState title="Nothing closing in the indexed window" /></div>}

      <SectionTitle title="Newly published" action={<Link className="btn btn-outline btn-sm" href="/grants">Full catalog</Link>} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {recent.map((gr) => <GrantCard key={gr.id} grant={gr} categories={db.categories} />)}
      </div>
    </div>
  );
}
