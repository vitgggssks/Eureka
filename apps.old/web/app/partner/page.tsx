import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db, partnerGrants } from "@/lib/store";
import { Stat, SectionTitle } from "@/components/ui";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function PartnerHome() {
  await dbReady;
  const user = requireUser();;
  const mine = partnerGrants(user);
  const org = db.orgs.find((o) => o.ownerUserId === user.id);
  const views = mine.reduce((a, g) => a + (db.views[g.id] || 0), 0);
  const clicks = mine.reduce((a, g) => a + (db.clicks[g.id] || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink">{org?.name || "Your organization"}</h1>
          <p className="text-sm text-muted mt-1">Publish grant programs, monitor applications and audience engagement.</p>
        </div>
        <Link href="/partner/grants" className="btn btn-primary">＋ Create grant program</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat value={mine.length} label="Your programs" hint={`${mine.filter((g) => g.status === "published").length} published · ${mine.filter((g) => g.verification_status === "pending").length} pending review`} />
        <Stat value={views} label="Program views" hint="Real view counters (this instance)" />
        <Stat value={clicks} label="Clicks to portal" />
        <Stat value={db.apiKeys.filter((k) => k.userId === user.id && !k.revoked).length} label="Active API keys" />
      </div>

      <section>
        <SectionTitle title="How publishing works" />
        <div className="card card-pad text-sm text-muted space-y-2">
          <p>1. You create a program — it lands in <strong className="text-ink">draft</strong> with <strong className="text-ink">verification=pending</strong>.</p>
          <p>2. Platform administrators verify the program against your official documents (Verification Queue).</p>
          <p>3. After approval it is published to the global catalog and becomes searchable, matchable and trackable by users.</p>
          <p>This gate protects applicants from fake listings — the same standard the ingestion pipeline enforces on crawled sources.</p>
        </div>
      </section>
    </div>
  );
}
