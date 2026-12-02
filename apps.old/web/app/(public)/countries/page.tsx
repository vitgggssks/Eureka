import Link from "next/link";
import { db } from "@/lib/store";
import { countryName } from "@/lib/format";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Countries" };

export default async function CountriesPage() {
  await dbReady;
  const counts: Record<string, number> = {};
  for (const gr of db.grants) {
    if (gr.status !== "published") continue;
    for (const c of gr.countries) counts[c] = (counts[c] || 0) + 1;
  }
  const regions = Array.from(db.countries.reduce((acc, c) => acc.add(c.region), new Set<string>()));
  return (
    <div className="shell py-10">
      <h1 className="h-section">Countries & Regions</h1>
      <p className="sub-section mb-8">Architecture is built for global scale: new countries are added to the reference dictionary without structural changes. Counts reflect programs in the current index.</p>
      {regions.map((r) => (
        <section key={r} className="mb-8">
          <h2 className="panel-title mb-3 text-base">{r}</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {db.countries.filter((c) => c.region === r).map((c) => (
              <Link key={c.code} href={`/countries/${c.code}`} className="card card-pad hover:border-brand transition-colors">
                <div className="font-medium text-sm text-ink">{countryName(c.code)}</div>
                <div className="text-xs text-muted mt-1">{counts[c.code] || 0} programs</div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
