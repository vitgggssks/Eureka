import { KanbanClient } from "@/components/kanban-client";

export const dynamic = "force-dynamic";

export default function ApplicationsPage() {
  return (
    <div>
      <h1 className="text-xl font-bold text-ink mb-1">My Applications — Pipeline & Tracker</h1>
      <p className="text-sm text-muted mb-5">Kanban board across the full application lifecycle. Every status change is written to the history log.</p>
      <KanbanClient />
    </div>
  );
}
