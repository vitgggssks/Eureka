"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Country, GrantCategory } from "@/lib/types";
import { countryName } from "@/lib/format";

const CURRENCIES = ["USD", "EUR", "UAH", "GBP", "CAD", "AUD", "CHF"];
const CURRENCY_LABELS: Record<string, string> = {
  USD: "US Dollar ($)", EUR: "Euro (€)", UAH: "Ukrainian Hryvnia (₴)",
  GBP: "British Pound (£)", CAD: "Canadian Dollar (C$)", AUD: "Australian Dollar (A$)", CHF: "Swiss Franc (CHF)",
};

export function CatalogFilters({ countries, categories }: { countries: Country[]; categories: GrantCategory[] }) {
  const sp = useSearchParams();
  const router = useRouter();

  function set(key: string, value: string) {
    const p = new URLSearchParams(sp.toString());
    if (value) p.set(key, value); else p.delete(key);
    p.delete("page");
    router.push(`/grants?${p.toString()}`);
  }

  return (
    <aside className="card card-pad space-y-4 lg:sticky lg:top-20">
      <div className="font-semibold text-sm text-ink">Filters</div>
      <div>
        <label className="label">Keyword</label>
        <input defaultValue={sp.get("q") || ""} className="input" placeholder="Search grants…" onKeyDown={(e) => { if (e.key === "Enter") set("q", (e.target as HTMLInputElement).value); }} />
      </div>
      <div>
        <label className="label">Country / region</label>
        <select value={sp.get("country") || ""} onChange={(e) => set("country", e.target.value)} className="select">
          <option value="">All countries</option>
          {countries.map((c) => <option key={c.code} value={c.code}>{countryName(c.code)}</option>)}
        </select>
      </div>
      <div>
        <label className="label">Funding type</label>
        <select value={sp.get("type") || ""} onChange={(e) => set("type", e.target.value)} className="select">
          <option value="">All types</option>
          <option value="state">State</option>
          <option value="international">International</option>
          <option value="municipal">Municipal</option>
          <option value="communal">Communal</option>
          <option value="private">Private</option>
        </select>
      </div>
      <div>
        <label className="label">Category</label>
        <select value={sp.get("category") || ""} onChange={(e) => set("category", e.target.value)} className="select">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label">Display currency</label>
        <select value={sp.get("cur") || "USD"} onChange={(e) => set("cur", e.target.value)} className="select">
          {CURRENCIES.map((c) => <option key={c} value={c}>{CURRENCY_LABELS[c]}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label">Min amount</label>
          <input defaultValue={sp.get("min") || ""} inputMode="numeric" className="input" onBlur={(e) => set("min", e.target.value)} />
        </div>
        <div>
          <label className="label">Max amount</label>
          <input defaultValue={sp.get("max") || ""} inputMode="numeric" className="input" onBlur={(e) => set("max", e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label">Sort</label>
        <select value={sp.get("sort") || ""} onChange={(e) => set("sort", e.target.value)} className="select">
          <option value="">Newest first</option>
          <option value="deadline">Deadline soonest</option>
          <option value="amount_desc">Largest funding</option>
        </select>
      </div>
      <label className="flex items-center gap-2 text-sm text-muted">
        <input type="checkbox" className="checkbox" checked={sp.get("open") === "1"} onChange={(e) => set("open", e.target.checked ? "1" : "")} />
        Open calls only
      </label>
      <button onClick={() => router.push("/grants")} className="btn btn-outline btn-sm w-full">Reset filters</button>
    </aside>
  );
}
