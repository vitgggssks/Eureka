import Link from "next/link";
import { notFound } from "next/navigation";
import { db, searchGrants } from "@/lib/store";
import { GrantCard } from "@/components/grant-card";
import { EmptyState } from "@/components/ui";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function CategoryPage({ params }: { params: { slug: string } }) {
  await dbReady;
  const cat = db.categories.find((c) => c.slug === params.slug);
  if (!cat) notFound();
  const res = searchGrants({ category: cat.slug, limit: 24 });
  return (
    <div className="shell py-10">
      <div className="mb-6">
        <div className="text-3xl mb-2">{cat.icon}</div>
        <h1 className="h-section">{cat.name}</h1>
        <p className="sub-section">{cat.description} · {res.total} programs in the index.</p>
      </div>
      {res.items.length === 0 ? (
        <EmptyState title="No programs in this category yet" sub="The ingestion pipeline and partner submissions will populate categories as sources are onboarded." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {res.items.map((gr) => <GrantCard key={gr.id} grant={gr} categories={db.categories} />)}
        </div>
      )}
    </div>
  );
}
