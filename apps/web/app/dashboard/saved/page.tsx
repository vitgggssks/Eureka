import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db, listSaved } from "@/lib/store";
import { GrantCard } from "@/components/grant-card";
import { EmptyState } from "@/components/ui";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function SavedPage() {
  await dbReady;
  const user = requireUser();;
  const saved = listSaved(user.id).map((s) => db.grants.find((g) => g.id === s.grantId)).filter(Boolean) as typeof db.grants;
  return (
    <div>
      <h1 className="text-xl font-bold text-ink mb-1">Saved Grants</h1>
      <p className="text-sm text-muted mb-5">{saved.length} saved. Deadlines of saved grants generate automatic reminders within 14 days.</p>
      {saved.length === 0 ? (
        <EmptyState title="No saved grants yet" sub="Browse the catalog and press “Save grant” on interesting programs." action={<Link className="btn btn-primary btn-sm" href="/grants">Open catalog</Link>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {saved.map((gr) => <GrantCard key={gr.id} grant={gr} categories={db.categories} />)}
        </div>
      )}
    </div>
  );
}
