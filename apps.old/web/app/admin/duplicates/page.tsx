import Link from "next/link";
import { duplicatePairs } from "@/lib/store";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function DuplicatesPage() {
  await dbReady;
  const pairs = duplicatePairs();
  return (
    <div>
      <h1 className="text-xl font-bold text-ink mb-1">Duplicate Detection</h1>
      <p className="text-sm text-muted mb-4">
        Suspected duplicates found by the deduplication agent (URL exact-match plus title token Jaccard ≥ 0.8).
        Suspects are flagged for human review — never silently merged or deleted.
      </p>
      {pairs.length === 0 ? (
        <div className="card card-pad text-sm text-muted">No suspected duplicates in the current index.</div>
      ) : (
        <div className="space-y-3">
          {pairs.map((p, i) => (
            <div key={i} className="card card-pad flex items-start justify-between gap-4 flex-wrap">
              <div className="text-sm">
                <div><Link className="link" href={`/grants/${p.a.slug}`}>{p.a.title}</Link> <span className="badge badge-muted ml-1">{p.a.source_id}</span></div>
                <div className="mt-1"><Link className="link" href={`/grants/${p.b.slug}`}>{p.b.title}</Link> <span className="badge badge-muted ml-1">{p.b.source_id}</span></div>
              </div>
              <span className="badge badge-warn">similarity {p.similarity}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
