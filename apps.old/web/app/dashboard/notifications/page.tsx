import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { notificationsForUser } from "@/lib/store";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  await dbReady;
  const user = requireUser();;
  const items = notificationsForUser(user.id);
  return (
    <div className="max-w-2xl">
      <h1 className="text-xl font-bold text-ink mb-1">Notifications</h1>
      <p className="text-sm text-muted mb-5">Derived from your real data: saved-grant deadlines and application status changes. Email delivery is handled by the BullMQ worker in production.</p>
      <div className="card divide-y divide-line">
        {items.length === 0 && <div className="p-4 text-sm text-muted">Nothing yet.</div>}
        {items.map((n) => (
          <Link key={n.id} href={n.href} className="flex items-start gap-3 p-3.5 hover:bg-brand-soft/40 text-sm">
            <span>{n.kind === "deadline" ? "⏰" : "📋"}</span>
            <span><strong className="text-ink">{n.title}.</strong> <span className="text-muted">{n.body}</span> <span className="text-muted/60 text-xs">({n.at.slice(0, 10)})</span></span>
          </Link>
        ))}
      </div>
    </div>
  );
}
