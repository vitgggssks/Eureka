import Link from "next/link";
import { db } from "@/lib/store";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Grant Categories" };

export default async function CategoriesPage() {
  await dbReady;
  const counts: Record<string, number> = {};
  for (const gr of db.grants) {
    if (gr.status !== "published") continue;
    for (const c of gr.categories) counts[c] = (counts[c] || 0) + 1;
  }
  return (
    <div className="shell py-10">
      <h1 className="h-section">Grant Categories</h1>
      <p className="sub-section mb-8">{db.categories.length} categories covering all program families listed in the platform scope.</p>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {db.categories.map((c) => (
          <Link key={c.slug} href={`/categories/${c.slug}`} className="card card-pad hover:border-brand transition-colors">
            <div className="text-2xl mb-2">{c.icon}</div>
            <div className="font-semibold text-sm text-ink">{c.name}</div>
            <p className="text-xs text-muted mt-1">{c.description}</p>
            <div className="badge badge-brand mt-3">{counts[c.slug] || 0} programs</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
