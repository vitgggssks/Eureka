import Link from "next/link";
import React from "react";

/* Presentational building blocks (server-safe, no client JS). */

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>;
}

export function Stat({ value, label, hint }: { value: React.ReactNode; label: string; hint?: string }) {
  return (
    <div className="card card-pad">
      <div className="text-2xl font-bold text-ink">{value}</div>
      <div className="text-sm text-muted mt-1">{label}</div>
      {hint && <div className="text-xs text-muted/80 mt-1">{hint}</div>}
    </div>
  );
}

export function SectionTitle({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-5">
      <div>
        <h2 className="h-section">{title}</h2>
        {sub && <p className="sub-section">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="card card-pad text-center py-12">
      <div className="text-muted text-sm">{title}</div>
      {sub && <div className="text-xs text-muted/70 mt-1 max-w-md mx-auto">{sub}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Pagination({ page, pages, makeHref }: { page: number; pages: number; makeHref: (p: number) => string }) {
  if (pages <= 1) return null;
  const nums: number[] = [];
  for (let p = 1; p <= pages; p++) nums.push(p);
  return (
    <nav className="flex items-center gap-1.5 mt-6 flex-wrap">
      {page > 1 && <Link className="btn btn-outline btn-sm" href={makeHref(page - 1)}>← Prev</Link>}
      {nums.slice(Math.max(0, page - 3), Math.max(0, page - 3) + 5).map((p) => (
        <Link key={p} href={makeHref(p)} className={`btn btn-sm ${p === page ? "btn-primary" : "btn-outline"}`}>{p}</Link>
      ))}
      {page < pages && <Link className="btn btn-outline btn-sm" href={makeHref(page + 1)}>Next →</Link>}
    </nav>
  );
}

export function DemoBadge() {
  return <span className="badge badge-demo" title="Sample record — not a real funding call">Demo</span>;
}

export function TypeBadge({ type }: { type: string }) {
  const map: Record<string, [string, string]> = {
    state: ["State", "badge-brand"], international: ["International", "badge-ok"],
    municipal: ["Municipal", "badge-warn"], communal: ["Communal", "badge-muted"], private: ["Private", "badge-brand"]
  };
  const [label, cls] = map[type] || [type, "badge-muted"];
  return <span className={`badge ${cls}`}>{label}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    published: "badge-ok", draft: "badge-muted", closed: "badge-bad", archived: "badge-muted",
    pending: "badge-warn", verified: "badge-ok", rejected: "badge-bad", unverified: "badge-muted", demo: "badge-demo",
    active: "badge-ok", trialing: "badge-warn", canceled: "badge-muted", past_due: "badge-bad",
    paid: "badge-ok", refunded: "badge-muted", failed: "badge-bad"
  };
  return <span className={`badge ${map[status] || "badge-muted"}`}>{status.replace(/_/g, " ")}</span>;
}

export function Progress({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(100, value));
  const color = pct >= 75 ? "#16A34A" : pct >= 50 ? "#2563EB" : pct >= 30 ? "#F59E0B" : "#DC2626";
  return (
    <div className="score-bar" title={`${pct}%`}>
      <div style={{ width: `${pct}%`, background: color }} className="h-full rounded-full" />
    </div>
  );
}
