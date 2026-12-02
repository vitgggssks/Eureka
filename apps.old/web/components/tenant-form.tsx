"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function TenantForm() {
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [color, setColor] = useState("#2563EB");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/v1/admin/actions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_tenant", id: "", name, domain, primaryColor: color, ownerEmail: email })
      });
      const d = await r.json();
      setMsg(r.ok ? `✓ Tenant created: ${d.tenant.domain} (status: pending — DNS + branding setup required before activation).` : d.error);
      if (r.ok) { setName(""); setDomain(""); setEmail(""); router.refresh(); }
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="card card-pad space-y-3 max-w-2xl">
      <div className="panel-title">Provision new white-label tenant</div>
      <div className="grid md:grid-cols-2 gap-3">
        <div><label className="label">Client name</label><input required value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="City Commercial Bank" /></div>
        <div><label className="label">Portal domain</label><input required value={domain} onChange={(e) => setDomain(e.target.value)} className="input" placeholder="grants.bank.com" /></div>
        <div><label className="label">Primary color</label><input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="input !p-1 h-10" /></div>
        <div><label className="label">Owner email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="admin@bank.com" /></div>
      </div>
      {msg && <div className="text-sm text-muted bg-brand-soft border border-blue-200 rounded-lg p-3">{msg}</div>}
      <button disabled={busy} className="btn btn-primary">{busy ? "Provisioning…" : "Create tenant"}</button>
      <p className="text-xs text-muted">Activation flow: create → verify domain ownership (DNS TXT) → apply branding → seed catalog → go live. Data isolation: every table carries tenant_id with row-level scoping.</p>
    </form>
  );
}
