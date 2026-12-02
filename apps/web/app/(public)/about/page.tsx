import Link from "next/link";

export const metadata = { title: "About" };

export default function AboutPage() {
  return (
    <div className="shell py-10 max-w-4xl">
      <h1 className="h-section">About GrantWorld</h1>
      <div className="card card-pad mt-6 space-y-4 text-sm text-muted leading-relaxed">
        <p><strong className="text-ink">Mission.</strong> GrantWorld exists to make funding opportunities universally discoverable. Every year, billions in grant funding go unclaimed simply because potential applicants never learn about the programs in time. We aggregate the world&apos;s grant landscape into one searchable, explainable platform.</p>
        <p><strong className="text-ink">What we aggregate.</strong> State grants, international programs, municipal funding, communal and community programs, private foundations, charitable funds, corporate programs, accelerators, impact funding, research and science grants, education and scholarships, agriculture and industry programs, energy and environment grants, and support programs for entrepreneurs, communities, NGOs and individuals.</p>
        <p><strong className="text-ink">Data honesty.</strong> We do not fabricate grant listings. Records enter the platform through the automated ingestion pipeline from verified official sources — or are published directly by verified donor organizations. Every record carries its provenance: source, original URL, extraction confidence and verification status. Unknown fields remain explicitly unknown.</p>
        <p><strong className="text-ink">Technology.</strong> Next.js + TypeScript frontend, NestJS API, PostgreSQL with PostGIS and pgvector, OpenSearch, Redis, BullMQ workers for the ingestion pipeline, and a pluggable LLM router for AI features. See the open architecture documentation in the repository.</p>
        <p><strong className="text-ink">Compliance.</strong> We use official APIs, permitted scraping and partnership feeds. We do not circumvent technical restrictions of donor websites, and we always link back to the official source.</p>
        <Link href="/contact" className="btn btn-primary btn-sm">Get in touch →</Link>
      </div>
    </div>
  );
}
