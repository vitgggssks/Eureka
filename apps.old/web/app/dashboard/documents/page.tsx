export const dynamic = "force-dynamic";

export default function DocumentsPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-xl font-bold text-ink mb-1">Document Storage</h1>
      <p className="text-sm text-muted mb-5">Central storage for registration documents, audits, letters of intent and submissions. Files are stored in S3-compatible storage (MinIO in docker-compose) via the NestJS API.</p>
      <div className="card card-pad border-dashed text-center py-10">
        <div className="text-muted text-sm">S3 upload UI activates when the API storage backend is configured (see docs/DEPLOYMENT.md → S3_STORAGE_* env vars).</div>
        <div className="text-xs text-muted/70 mt-2">Until then, attach documents directly on donor portals during submission and record confirmations in the Application Tracker.</div>
      </div>
    </div>
  );
}
