"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Country, MatchResult } from "@/lib/types";
import { countryName } from "@/lib/format";
import { Progress } from "./ui";

const LEGAL_FORMS = ["SME", "LLC", "Joint-stock company", "NGO", "Foundation", "Municipality", "University", "Research organization", "Individual", "Farm household", "Cooperative", "Startup"];
const INDUSTRIES = ["Manufacturing", "Renewable Energy", "ICT", "Agriculture", "Food Processing", "Health", "Education", "Culture", "Research", "Construction", "Transport", "Tourism", "Social Innovation"];

export function MatchingClient({ countries, defaults }: {
  countries: Country[];
  defaults: { countryCode?: string; legalForm?: string; industries?: string[]; employees?: number | null; ageMonths?: number | null };
}) {
  const [countryCode, setCountryCode] = useState(defaults.countryCode || "UA");
  const [legalForm, setLegalForm] = useState(defaults.legalForm || "SME");
  const [industries, setIndustries] = useState<string[]>(defaults.industries || []);
  const [employees, setEmployees] = useState(String(defaults.employees ?? ""));
  const [ageMonths, setAgeMonths] = useState(String(defaults.ageMonths ?? ""));
  const [fundingMin, setFundingMin] = useState("");
  const [fundingMax, setFundingMax] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [coFinancingAvailable, setCofin] = useState(true);
  const [projectSummary, setSummary] = useState("");
  const [results, setResults] = useState<MatchResult[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (defaults.industries?.length) setIndustries(defaults.industries); }, [defaults.industries]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await fetch("/api/v1/matching", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          countryCode, legalForm, industries,
          employees: employees ? Number(employees) : null,
          ageMonths: ageMonths ? Number(ageMonths) : null,
          fundingMin: fundingMin ? Number(fundingMin) : null,
          fundingMax: fundingMax ? Number(fundingMax) : null,
          currency, coFinancingAvailable, projectSummary
        })
      });
      const d = await r.json();
      setResults(d.matches || []);
    } finally { setBusy(false); }
  }

  return (
    <div className="grid xl:grid-cols-[380px_1fr] gap-6 items-start">
      <form onSubmit={submit} className="card card-pad space-y-4 xl:sticky xl:top-20">
        <div>
          <label className="label">Country of registration</label>
          <select value={countryCode} onChange={(e) => setCountryCode(e.target.value)} className="select">
            {countries.map((c) => <option key={c.code} value={c.code}>{countryName(c.code)}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Legal form / applicant type</label>
          <select value={legalForm} onChange={(e) => setLegalForm(e.target.value)} className="select">
            {LEGAL_FORMS.map((f) => <option key={f}>{f}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Industries</label>
          <div className="flex flex-wrap gap-1.5">
            {INDUSTRIES.map((i) => (
              <button type="button" key={i}
                onClick={() => setIndustries((prev) => prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i])}
                className={`badge cursor-pointer ${industries.includes(i) ? "badge-brand" : "badge-muted"}`}>{i}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Employees</label><input value={employees} onChange={(e) => setEmployees(e.target.value)} inputMode="numeric" className="input" placeholder="45" /></div>
          <div><label className="label">Age, months</label><input value={ageMonths} onChange={(e) => setAgeMonths(e.target.value)} inputMode="numeric" className="input" placeholder="38" /></div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div><label className="label">Need min</label><input value={fundingMin} onChange={(e) => setFundingMin(e.target.value)} inputMode="numeric" className="input" placeholder="50000" /></div>
          <div><label className="label">Need max</label><input value={fundingMax} onChange={(e) => setFundingMax(e.target.value)} inputMode="numeric" className="input" placeholder="400000" /></div>
          <div><label className="label">Currency</label>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="select"><option>EUR</option><option>USD</option><option>UAH</option><option>PLN</option><option>GBP</option></select>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" className="checkbox" checked={coFinancingAvailable} onChange={(e) => setCofin(e.target.checked)} />
          Co-financing available
        </label>
        <div>
          <label className="label">Project summary (optional)</label>
          <textarea rows={3} value={projectSummary} onChange={(e) => setSummary(e.target.value)} className="textarea" placeholder="e.g. Building a renewable energy production facility…" />
        </div>
        <button disabled={busy} className="btn btn-primary w-full">{busy ? "Scoring programs…" : "🎯 Find my matches"}</button>
        <p className="text-xs text-muted">Profile is saved to your account automatically. Scoring is deterministic and explainable — no black box.</p>
      </form>

      <div className="space-y-4">
        {!results && <div className="card card-pad text-center text-sm text-muted py-14">Fill the profile and run matching — you&apos;ll get scored programs with met/unmet eligibility criteria, reasons and recommendations.</div>}
        {results && results.length === 0 && <div className="card card-pad text-center text-sm text-muted py-14">No published programs to score yet.</div>}
        {results?.map((m) => (
          <div key={m.grant.id} className="card card-pad">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="min-w-0">
                <div className="flex gap-2 items-center flex-wrap mb-1">
                  {m.grant.is_demo && <span className="badge badge-demo">Demo</span>}
                  {!m.eligible && <span className="badge badge-bad">not eligible</span>}
                </div>
                <Link href={`/grants/${m.grant.slug}`} className="font-semibold text-ink hover:text-brand">{m.grant.title}</Link>
                <div className="text-xs text-muted mt-1">{m.grant.countries.map(countryName).join(", ")}</div>
              </div>
              <div className="w-36 shrink-0">
                <div className="flex justify-between text-xs mb-1"><span className="text-muted">Match</span><span className="font-bold text-ink">{m.score}%</span></div>
                <Progress value={m.score} />
                <div className="flex justify-between text-[10px] text-muted mt-1">
                  <span title="Eligibility rules layer (60% weight)">rules {m.ruleScore ?? "—"}%</span>
                  <span title="Semantic fit layer (40% weight)">semantic {m.semanticScore ?? "—"}%</span>
                </div>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4 mt-4 text-xs">
              <div>
                <div className="font-semibold text-ok mb-1.5">✓ Met criteria</div>
                <ul className="space-y-1 text-muted">{m.met.map((c) => <li key={c.code}><strong className="text-ink/80">{c.label}:</strong> {c.detail}</li>)}</ul>
              </div>
              {m.unmet.length > 0 && (
                <div>
                  <div className="font-semibold text-bad mb-1.5">✗ Unmet / unknown</div>
                  <ul className="space-y-1 text-muted">{m.unmet.map((c) => <li key={c.code}><strong className="text-ink/80">{c.label}:</strong> {c.detail}</li>)}</ul>
                </div>
              )}
            </div>
            {(m.reasons.length > 0 || m.recommendations.length > 0) && (
              <div className="mt-3 pt-3 border-t border-line grid md:grid-cols-2 gap-4 text-xs">
                {m.reasons.length > 0 && <div><span className="font-semibold text-bad">Reasons:</span><ul className="list-disc ml-4 mt-1 text-muted space-y-0.5">{m.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul></div>}
                {m.recommendations.length > 0 && <div><span className="font-semibold text-brand">Recommendations:</span><ul className="list-disc ml-4 mt-1 text-muted space-y-0.5">{m.recommendations.map((r, i) => <li key={i}>{r}</li>)}</ul></div>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
