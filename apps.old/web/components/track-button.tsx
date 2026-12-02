"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function TrackButton({ grantId }: { grantId: string }) {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function track() {
    setBusy(true);
    try {
      let r = await fetch("/api/v1/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grantId })
      });
      if (r.status === 401) {
        // Free demo mode: bootstrap an anonymous session, then retry — no registration.
        await fetch("/api/v1/auth/guest", { method: "POST" });
        r = await fetch("/api/v1/applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ grantId })
        });
      }
      if (r.ok) { setDone(true); router.refresh(); }
    } finally { setBusy(false); }
  }

  return (
    <button onClick={track} disabled={busy || done} className={`btn ${done ? "btn-primary" : "btn-outline"}`}>
      {done ? "✓ In your pipeline" : "＋ Track application"}
    </button>
  );
}
