"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function SaveButton({ grantId, initialSaved }: { grantId: string; initialSaved: boolean }) {
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function toggle() {
    setBusy(true);
    try {
      let r = await fetch("/api/v1/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grantId })
      });
      if (r.status === 401) {
        // Free demo mode: bootstrap an anonymous session, then retry — no registration.
        await fetch("/api/v1/auth/guest", { method: "POST" });
        r = await fetch("/api/v1/saved", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ grantId })
        });
      }
      if (!r.ok) return;
      const d = await r.json();
      setSaved(!!d.saved);
      router.refresh();
    } finally { setBusy(false); }
  }

  return (
    <button onClick={toggle} disabled={busy} className={`btn ${saved ? "btn-primary" : "btn-outline"}`}>
      {saved ? "★ Saved" : "☆ Save grant"}
    </button>
  );
}
