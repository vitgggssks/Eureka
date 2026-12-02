import { parseNaturalQuery } from "@/lib/nlSearch";
import { db, searchGrants } from "@/lib/store";
import { GrantCard } from "@/components/grant-card";
import { EmptyState } from "@/components/ui";
import Link from "next/link";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Natural Language Grant Search" };

export default async function SearchPage({ searchParams }: { searchParams: { q?: string } }) {
  await dbReady;
  const q = (searchParams.q || "").trim();
  const parsed = q ? parseNaturalQuery(q) : null;
  const res = parsed ? searchGrants({ ...parsed.filters, limit: 12 }) : null;

  return (
    <div className="shell py-10">
      <h1 className="h-section">Natural Language Search</h1>
      <p className="sub-section mb-6">Describe who you are and what you need. The parser extracts countries, sectors, amounts and applicant types deterministically — no hallucinated filters.</p>

      <form action="/search" className="card card-pad mb-6 flex flex-col md:flex-row gap-3">
        <input name="q" defaultValue={q} className="input md:flex-1" placeholder='e.g. "Find grants for a Ukrainian manufacturing company looking for €100,000 to build a renewable energy production facility"' />
        <button className="btn btn-primary whitespace-nowrap">Search</button>
      </form>

      {!q && <EmptyState title="Enter a natural-language query above" sub="Example: “education grants for Polish NGOs with deadlines this month”" />}

      {parsed && (
        <>
          <div className="card card-pad mb-6 bg-brand-soft border-blue-200">
            <div className="panel-title mb-2">We understood your request as:</div>
            <ul className="space-y-1 text-sm text-ink">
              {parsed.interpretation.map((x, i) => <li key={i}>• {x}</li>)}
            </ul>
            <div className="text-xs text-muted mt-2">Parser confidence: {Math.round(parsed.confidence * 100)}%</div>
          </div>
          {res && res.items.length > 0 ? (
            <>
              <p className="text-sm text-muted mb-4">{res.total} matching programs:</p>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {res.items.map((gr) => <GrantCard key={gr.id} grant={gr} categories={db.categories} />)}
              </div>
            </>
          ) : (
            <EmptyState
              title="No exact matches"
              sub="The interpretation above may be too narrow. Try the full catalog or AI Matching for personalized scoring."
              action={<div className="flex gap-2 justify-center"><Link className="btn btn-outline btn-sm" href="/grants">Open catalog</Link><Link className="btn btn-primary btn-sm" href="/dashboard/matching">AI Matching</Link></div>}
            />
          )}
        </>
      )}
    </div>
  );
}
