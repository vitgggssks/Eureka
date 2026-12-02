"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

/** Generic admin action button -> POST /api/v1/admin/actions */
export function AdminActionButton({ action, id, value, label, confirmText, className = "btn btn-outline btn-sm" }:
  { action: string; id: string; value?: unknown; label: string; confirmText?: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();

  async function run() {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/v1/admin/actions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id, value })
      });
      const d = await r.json();
      if (!r.ok) setMsg(d.error + (d.how_to ? ` — ${d.how_to}` : ""));
      else router.refresh();
    } finally { setBusy(false); }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button onClick={run} disabled={busy} className={className}>{busy ? "…" : label}</button>
      {msg && <span className="text-xs text-bad max-w-xs">{msg}</span>}
    </span>
  );
}
