"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { SourceConfig } from "@/lib/types";

export function SourceControls({ sources }: { sources: SourceConfig[] }) {
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ id: string; text: string } | null>(null);
  const router = useRouter();

  async function act(action: string, id: string, value?: unknown) {
    setBusy(id); setMsg(null);
    try {
      const r = await fetch("/api/v1/admin/actions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id, value })
      });
      const d = await r.json();
      if (!r.ok) setMsg({ id, text: d.error + (d.how_to ? ` — ${d.how_to}` : "") });
      else router.refresh();
    } finally { setBusy(""); }
  }

  return (
    <div className="space-y-3">
      {sources.map((s) => (
        <div key={s.id} className="card card-pad">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-ink text-sm">{s.name}</span>
                <span className={`badge ${s.enabled ? "badge-ok" : "badge-muted"}`}>{s.enabled ? "enabled" : "disabled"}</span>
                <span className="badge badge-muted">{s.type}</span>
                <span className="badge badge-muted">{s.country}</span>
                {s.requiresApiKey && <span className="badge badge-warn">needs key: {s.apiKeyEnv}</span>}
                {s.requiresVerification && <span className="badge badge-warn">URL needs admin verification</span>}
              </div>
              <div className="text-xs text-muted mt-1.5 break-all">{s.url}</div>
              <div className="text-xs text-muted mt-1">{s.notes}</div>
              <div className="text-xs text-muted mt-1">
                Frequency: every {s.frequencyHours}h · Last run: {s.lastRunAt ? s.lastRunAt.slice(0, 16).replace("T", " ") : "never"} · Found: {s.lastFound}
                {s.lastError && <span className="text-bad"> · Last error: {s.lastError}</span>}
              </div>
              {msg?.id === s.id && <div className="text-xs text-bad mt-1.5 bg-red-50 border border-red-200 rounded p-2">{msg.text}</div>}
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={() => act("toggle_source", s.id)} disabled={busy === s.id} className="btn btn-outline btn-sm">
                {busy === s.id ? "…" : s.enabled ? "Disable" : "Enable"}
              </button>
              <button onClick={() => act("run_source", s.id)} disabled={busy === s.id || !s.enabled} className="btn btn-primary btn-sm" title="Queue a crawl via the ingestion worker">
                {busy === s.id ? "…" : "Run now"}
              </button>
            </div>
          </div>
        </div>
      ))}
      <p className="text-xs text-muted">
        Compliance: adapters use official APIs and permitted public pages only; robots.txt and rate limits are respected;
        sources marked “needs admin verification” cannot be enabled for crawling until a human confirms the endpoint.
      </p>
    </div>
  );
}
