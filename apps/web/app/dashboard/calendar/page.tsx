import { CalendarClient } from "@/components/calendar-client";

export const dynamic = "force-dynamic";

export default function CalendarPage() {
  return (
    <div>
      <h1 className="text-xl font-bold text-ink mb-1">Grant Calendar</h1>
      <p className="text-sm text-muted mb-5">Deadline month view across the indexed catalog. Times are UTC dates from the source records.</p>
      <CalendarClient />
    </div>
  );
}
