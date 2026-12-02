import { db } from "@/lib/store";
import { DataTable } from "@/components/table";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function TaxonomyPage() {
  await dbReady;
  const counts: Record<string, number> = {};
  for (const gr of db.grants) for (const c of gr.countries) counts[c] = (counts[c] || 0) + 1;
  const catCounts: Record<string, number> = {};
  for (const gr of db.grants) for (const c of gr.categories) catCounts[c] = (catCounts[c] || 0) + 1;
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-ink">Countries Management</h1>
      <DataTable
        columns={[
          { key: "code", label: "Code", format: "code" },
          { key: "name", label: "Country" },
          { key: "region", label: "Region" },
          { key: "n", label: "Programs", format: "num" }
        ]}
        rows={db.countries.map((c) => ({ ...c, n: counts[c.code] || 0 }))}
      />
      <h1 className="text-xl font-bold text-ink">Categories Management</h1>
      <DataTable
        columns={[
          { key: "slug", label: "Slug", format: "code" },
          { key: "name", label: "Category" },
          { key: "n", label: "Programs", format: "num" }
        ]}
        rows={db.categories.map((c) => ({ ...c, n: catCounts[c.slug] || 0 }))}
      />
      <p className="text-xs text-muted">Taxonomy is data, not code: new countries and categories are added via the admin API without changing the platform architecture.</p>
    </div>
  );
}
