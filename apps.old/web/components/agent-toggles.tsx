"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AgentConfig } from "@/lib/types";

export function AgentToggles({ agents }: { agents: AgentConfig[] }) {
  const [busy, setBusy] = useState("");
  const router = useRouter();

  async function toggle(id: string, value?: boolean) {
    setBusy(id);
    try {
      await fetch("/api/v1/admin/actions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_agent", id, value })
      });
      router.refresh();
    } finally { setBusy(""); }
  }

  return (
    <div className="grid gap-3 md:grid-cols-2">
      {agents.map((a) => (
        <div key={a.id} className="card card-pad">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-ink text-sm">{a.name}</span>
                <span className="badge badge-muted">{a.kind}</span>
                <span className={`badge ${a.enabled ? "badge-ok" : "badge-muted"}`}>{a.enabled ? "enabled" : "disabled"}</span>
              </div>
              <div className="text-xs text-muted mt-1.5">{a.notes}</div>
              <div className="text-xs text-muted mt-1">Model: <code className="kbd">{a.model}</code></div>
            </div>
            <button onClick={() => toggle(a.id)} disabled={busy === a.id} className={`btn btn-sm shrink-0 ${a.enabled ? "btn-outline" : "btn-primary"}`}>
              {busy === a.id ? "…" : a.enabled ? "Disable" : "Enable"}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
