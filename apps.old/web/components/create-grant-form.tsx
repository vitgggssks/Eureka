"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { GrantCategory } from "@/lib/types";

export function CreateGrantForm({ categories }: { categories: GrantCategory[] }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({
    title: "", summary: "", countries: "UA", grant_type: "private", categories: [] as string[],
    funding_min: "", funding_max: "", currency: "EUR", deadline_at: "", application_url: "", source_url: "",
    legal_entities: "NGO, Municipality", co_financing_required: false, is_rolling: false
  });
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  function set(k: string, v: unknown) { setF((p) => ({ ...p, [k]: v })); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/v1/partner/grants", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: f.title, summary: f.summary, full_description: f.summary,
          countries: f.countries.split(",").map((x) => x.trim().toUpperCase()).filter(Boolean),
          grant_type: f.grant_type, categories: f.categories,
          funding_min: f.funding_min ? Number(f.funding_min) : null,
          funding_max: f.funding_max ? Number(f.funding_max) : null,
          currency: f.currency, deadline_at: f.deadline_at || null, is_rolling: f.is_rolling,
          application_url: f.application_url, source_url: f.source_url,
          legal_entities: f.legal_entities.split(",").map((x) => x.trim()).filter(Boolean),
          co_financing_required: f.co_financing_required
        })
      });
      const d = await r.json();
      if (!r.ok) setMsg(d.error || "Failed");
      else {
        setMsg("✓ Program saved as draft (verification pending). Platform admins will verify it against your official documents.");
        setF({ ...f, title: "", summary: "" });
        router.refresh();
      }
    } finally { setBusy(false); }
  }

  if (!open) {
    return <button onClick={() => setOpen(true)} className="btn btn-primary">＋ Create grant program</button>;
  }

  return (
    <form onSubmit={submit} className="card card-pad space-y-4">
      <div className="flex items-center justify-between">
        <div className="panel-title">New grant program</div>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost btn-sm">Close</button>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="md:col-span-2"><label className="label">Title *</label><input required value={f.title} onChange={(e) => set("title", e.target.value)} className="input" /></div>
        <div className="md:col-span-2"><label className="label">Summary *</label><textarea required rows={3} value={f.summary} onChange={(e) => set("summary", e.target.value)} className="textarea" /></div>
        <div><label className="label">Countries (ISO codes, comma-sep) *</label><input required value={f.countries} onChange={(e) => set("countries", e.target.value)} className="input" placeholder="UA, PL" /></div>
        <div><label className="label">Program type</label>
          <select value={f.grant_type} onChange={(e) => set("grant_type", e.target.value)} className="select">
            <option value="state">State</option><option value="international">International</option>
            <option value="municipal">Municipal</option><option value="communal">Communal</option><option value="private">Private</option>
          </select>
        </div>
        <div><label className="label">Categories</label>
          <div className="flex flex-wrap gap-1.5">
            {categories.slice(0, 10).map((c) => (
              <button type="button" key={c.slug} onClick={() => set("categories", f.categories.includes(c.slug) ? f.categories.filter((x) => x !== c.slug) : [...f.categories, c.slug])}
                className={`badge cursor-pointer ${f.categories.includes(c.slug) ? "badge-brand" : "badge-muted"}`}>{c.name}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div><label className="label">Min</label><input value={f.funding_min} onChange={(e) => set("funding_min", e.target.value)} inputMode="numeric" className="input" /></div>
          <div><label className="label">Max</label><input value={f.funding_max} onChange={(e) => set("funding_max", e.target.value)} inputMode="numeric" className="input" /></div>
          <div><label className="label">Currency</label>
            <select value={f.currency} onChange={(e) => set("currency", e.target.value)} className="select"><option>EUR</option><option>USD</option><option>UAH</option><option>PLN</option><option>GBP</option></select>
          </div>
        </div>
        <div><label className="label">Deadline (or rolling)</label><input type="date" value={f.deadline_at} onChange={(e) => set("deadline_at", e.target.value)} className="input" /></div>
        <div><label className="label">Official program URL</label><input value={f.source_url} onChange={(e) => set("source_url", e.target.value)} className="input" placeholder="https://…" /></div>
        <div><label className="label">Application portal URL</label><input value={f.application_url} onChange={(e) => set("application_url", e.target.value)} className="input" placeholder="https://…" /></div>
        <div><label className="label">Eligible legal forms</label><input value={f.legal_entities} onChange={(e) => set("legal_entities", e.target.value)} className="input" /></div>
        <div className="flex gap-6 pt-5">
          <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" className="checkbox" checked={f.co_financing_required} onChange={(e) => set("co_financing_required", e.target.checked)} /> Co-financing required</label>
          <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" className="checkbox" checked={f.is_rolling} onChange={(e) => set("is_rolling", e.target.checked)} /> Rolling intake</label>
        </div>
      </div>
      {msg && <div className="text-sm text-muted bg-brand-soft border border-blue-200 rounded-lg p-3">{msg}</div>}
      <button disabled={busy} className="btn btn-primary">{busy ? "Saving…" : "Save program (pending verification)"}</button>
    </form>
  );
}
