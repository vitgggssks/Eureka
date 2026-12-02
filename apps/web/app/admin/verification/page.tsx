import Link from "next/link";
import { db } from "@/lib/store";
import { AdminActionButton } from "@/components/admin-actions";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function VerificationQueuePage() {
  await dbReady;
  const queue = db.grants.filter((g) => g.verification_status === "pending" || g.verification_status === "unverified");
  return (
    <div>
      <h1 className="text-xl font-bold text-ink mb-1">Verification Queue</h1>
      <p className="text-sm text-muted mb-4">
        Records awaiting human verification: ingested items from sources and partner submissions.
        Verify only after checking the official source — verification is what makes a record publishable.
      </p>
      {queue.length === 0 ? (
        <div className="card card-pad text-sm text-muted">Queue is empty. New ingested and partner-submitted records appear here automatically.</div>
      ) : (
        <div className="space-y-3">
          {queue.map((g) => (
            <div key={g.id} className="card card-pad">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="badge badge-warn">{g.verification_status}</span>
                    <span className="badge badge-muted">{g.grant_type}</span>
                    <span className="badge badge-muted">{g.source_id}</span>
                    {g.source_url.startsWith("http") && <a className="link text-xs" href={g.source_url} target="_blank" rel="noreferrer">check official source ↗</a>}
                  </div>
                  <Link href={`/grants/${g.slug}`} className="font-medium text-ink hover:text-brand">{g.title}</Link>
                  <p className="text-xs text-muted mt-1 line-clamp-2">{g.summary || "(no summary)"}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <AdminActionButton action="verify_grant" id={g.id} label="✓ Verify & publish" className="btn btn-primary btn-sm"
                    confirmText="Confirm you checked this record against its official source." />
                  <AdminActionButton action="reject_grant" id={g.id} label="Reject" className="btn btn-danger btn-sm"
                    confirmText="Reject and archive this record?" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
