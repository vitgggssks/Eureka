import Link from "next/link";
import { notFound } from "next/navigation";
import { db, searchGrants } from "@/lib/store";
import { GrantCard } from "@/components/grant-card";
import { EmptyState } from "@/components/ui";
import { countryName } from "@/lib/format";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function CountryPage({ params }: { params: { code: string } }) {
  await dbReady;
  const code = params.code.toUpperCase();
  const country = db.countries.find((c) => c.code === code);
  if (!country) notFound();
  const res = searchGrants({ country: code, limit: 24 });
  const open = res.items.filter((g) => g.is_rolling || (g.deadline_at && g.deadline_at >= new Date().toISOString().slice(0, 10)));
  return (
    <div className="shell py-10">
      <div className="flex items-end justify-between flex-wrap gap-3 mb-6">
        <div>
          <h1 className="h-section">Grants in {countryName(code)}</h1>
          <p className="sub-section">{res.total} programs indexed for this geography · {open.length} currently open.</p>
        </div>
        <Link href={`/grants?country=${code}&open=1&sort=deadline`} className="btn btn-primary btn-sm">Open calls only</Link>
      </div>
      {res.items.length === 0 ? (
        <EmptyState title="No programs indexed for this country yet" sub="Register ingestion sources for this geography via the admin panel — the pipeline is designed to onboard new countries without code changes." action={<Link className="btn btn-outline btn-sm" href="/countries">Back to all countries</Link>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {res.items.map((gr) => <GrantCard key={gr.id} grant={gr} categories={db.categories} />)}
        </div>
      )}
    </div>
  );
}
