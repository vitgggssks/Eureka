"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Country } from "@/lib/types";
import { countryName } from "@/lib/format";

const TYPES = [
  { v: "", l: "All funding types" },
  { v: "state", l: "State grants" },
  { v: "international", l: "International programs" },
  { v: "municipal", l: "Municipal grants" },
  { v: "communal", l: "Communal & community" },
  { v: "private", l: "Private & corporate funds" }
];

export function HeroSearch({ countries }: { countries: Country[] }) {
  const [q, setQ] = useState("");
  const [country, setCountry] = useState("");
  const [type, setType] = useState("");
  const router = useRouter();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (country) p.set("country", country);
    if (type) p.set("type", type);
    router.push(`/grants?${p.toString()}`);
  }

  return (
    <form onSubmit={submit} className="card p-4 lg:p-5 w-full">
      <div className="flex flex-col lg:flex-row gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="input lg:flex-1 lg:text-base"
          placeholder='Ask in natural language, e.g. "Find grants for a Ukrainian manufacturing company looking for €100,000 to build a renewable energy production facility"'
        />
        <div className="flex gap-3">
          <select value={country} onChange={(e) => setCountry(e.target.value)} className="select lg:w-44">
            <option value="">🌍 All countries</option>
            {countries.map((c) => <option key={c.code} value={c.code}>{countryName(c.code)}</option>)}
          </select>
          <select value={type} onChange={(e) => setType(e.target.value)} className="select lg:w-52">
            {TYPES.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}
          </select>
          <button type="submit" className="btn btn-primary whitespace-nowrap">Search</button>
        </div>
      </div>
      <p className="text-xs text-muted mt-2.5">Natural-language search understands countries, sectors, amounts and applicant types. Try the example above.</p>
    </form>
  );
}
