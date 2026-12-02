import { db } from "@/lib/store";
import { SourceControls } from "@/components/source-controls";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function SourcesPage() {
  await dbReady;
  return (
    <div>
      <h1 className="text-xl font-bold text-ink mb-1">Sources & Crawlers Management</h1>
      <p className="text-sm text-muted mb-4">
        Registered ingestion sources. The crawler workers (workers/ingestion) push results to
        <code className="kbd mx-1">POST /api/v1/ingest</code> using the ingestion token. “Run now” queues a crawl only when the
        worker URL is configured — otherwise the platform says so honestly instead of pretending.
      </p>
      <SourceControls sources={db.sources.map((s) => ({ ...s }))} />
    </div>
  );
}
