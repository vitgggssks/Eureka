"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

interface Ev { date: string; title: string; slug: string; demo: boolean; }

export function CalendarClient() {
  const [events, setEvents] = useState<Ev[]>([]);
  const [cursor, setCursor] = useState(() => { const d = new Date(); return { y: d.getUTCFullYear(), m: d.getUTCMonth() }; });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/grants?limit=60&sort=deadline")
      .then((r) => r.json())
      .then((d) => {
        const evs: Ev[] = (d.items || [])
          .filter((g: { deadline_at: string | null }) => g.deadline_at)
          .map((g: { id: string; title: string; slug: string; deadline_at: string; is_demo: boolean }) => ({ date: g.deadline_at, title: g.title, slug: g.slug, demo: g.is_demo }));
        setEvents(evs);
        setLoading(false);
      });
  }, []);

  const grid = useMemo(() => {
    const first = new Date(Date.UTC(cursor.y, cursor.m, 1));
    const startDow = (first.getUTCDay() + 6) % 7; // Monday first
    const daysInMonth = new Date(Date.UTC(cursor.y, cursor.m + 1, 0)).getUTCDate();
    const cells: Array<{ iso: string; day: number | null }> = [];
    for (let i = 0; i < startDow; i++) cells.push({ iso: "", day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ iso: `${cursor.y}-${String(cursor.m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`, day: d });
    }
    return cells;
  }, [cursor]);

  const monthName = new Date(Date.UTC(cursor.y, cursor.m, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

  function shift(delta: number) {
    setCursor((c) => {
      const m = c.m + delta;
      return { y: c.y + Math.floor(m / 12), m: ((m % 12) + 12) % 12 };
    });
  }

  if (loading) return <div className="card card-pad text-sm text-muted">Loading deadlines…</div>;

  return (
    <div className="card card-pad max-w-3xl">
      <div className="flex items-center justify-between mb-4">
        <button onClick={() => shift(-1)} className="btn btn-outline btn-sm">← Prev</button>
        <div className="font-semibold text-ink">{monthName}</div>
        <button onClick={() => shift(1)} className="btn btn-outline btn-sm">Next →</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="text-muted font-semibold py-1">{d}</div>)}
        {grid.map((cell, i) => {
          const evs = cell.iso ? events.filter((e) => e.date === cell.iso) : [];
          return (
            <div key={i} className={`min-h-16 rounded-lg border p-1 text-left ${cell.iso ? "border-line bg-surface" : "border-transparent"}`}>
              {cell.day && <div className="text-xs text-muted px-0.5">{cell.day}</div>}
              {evs.map((e) => (
                <Link key={e.slug} href={`/grants/${e.slug}`} className={`block mt-0.5 rounded px-1 py-0.5 text-[10px] leading-tight ${e.demo ? "bg-amber-50 text-amber-700 hover:bg-amber-100" : "bg-blue-50 text-brand hover:bg-blue-100"}`}>
                  {e.title.length > 34 ? e.title.slice(0, 34) + "…" : e.title}
                </Link>
              ))}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted mt-3">Blue = ingested records · Amber = demo records. Saved-grant reminders sync with this calendar.</p>
    </div>
  );
}
