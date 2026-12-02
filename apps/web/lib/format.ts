/** Formatting helpers (server + client safe, UTC-stable to avoid hydration mismatch). */

export function fmtMoney(amount: number | null | undefined, currency: string | null | undefined): string {
  if (amount === null || amount === undefined) return "—";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 0
    }).format(amount);
  } catch {
    return `${amount.toLocaleString("en-US")} ${currency || ""}`;
  }
}

/** Compact money display for aggregates: $1.24B / $850M / $12,500. */
export function fmtMoneyCompact(amount: number, currency: string | null | undefined): string {
  const sym = !currency || currency === "*" ? "$" : currency === "USD" ? "$" : `${currency} `;
  if (amount >= 1e12) return `${sym}${(amount / 1e12).toFixed(2)}T`;
  if (amount >= 1e9) return `${sym}${(amount / 1e9).toFixed(2)}B`;
  if (amount >= 1e6) return `${sym}${(amount / 1e6).toFixed(1)}M`;
  if (amount >= 1e3) return `${sym}${Math.round(amount / 1e3)}K`;
  return `${sym}${amount.toLocaleString("en-US")}`;
}

export function fmtRange(min: number | null, max: number | null, currency: string | null): string {
  if (min === null && max === null) return "See official source";
  if (min !== null && max !== null && min !== max) return `${fmtMoney(min, currency)} – ${fmtMoney(max, currency)}`;
  return fmtMoney(min ?? max, currency);
}

export function fmtDate(d: string | null | undefined): string {
  if (!d) return "—";
  // d is expected as ISO date (yyyy-mm-dd or full ISO) — format UTC-stable
  const date = d.length === 10 ? new Date(d + "T00:00:00Z") : new Date(d);
  if (isNaN(date.getTime())) return d;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

export function daysUntil(d: string | null | undefined): number | null {
  if (!d) return null;
  const target = new Date((d.length === 10 ? d + "T00:00:00Z" : d));
  if (isNaN(target.getTime())) return null;
  const now = new Date();
  return Math.ceil((target.getTime() - now.getTime()) / 86400000);
}

export function deadlineLabel(d: string | null, rolling: boolean): { text: string; cls: string } {
  if (rolling) return { text: "Rolling / open", cls: "badge-ok" };
  const days = daysUntil(d);
  if (days === null) return { text: "See official source", cls: "badge-muted" };
  if (days < 0) return { text: `Closed ${-days}d ago`, cls: "badge-muted" };
  if (days <= 14) return { text: `${days} days left`, cls: "badge-bad" };
  if (days <= 45) return { text: `${days} days left`, cls: "badge-warn" };
  return { text: fmtDate(d), cls: "badge-brand" };
}

export const COUNTRY_NAMES: Record<string, string> = {
  "*": "Worldwide", US: "United States", UA: "Ukraine", DE: "Germany", PL: "Poland", FR: "France",
  ES: "Spain", IT: "Italy", GB: "United Kingdom", CA: "Canada", AU: "Australia", AT: "Austria",
  BE: "Belgium", BG: "Bulgaria", HR: "Croatia", CY: "Cyprus", CZ: "Czechia", DK: "Denmark",
  EE: "Estonia", FI: "Finland", GR: "Greece", HU: "Hungary", IE: "Ireland", LV: "Latvia",
  LT: "Lithuania", LU: "Luxembourg", MT: "Malta", NL: "Netherlands", PT: "Portugal", RO: "Romania",
  SK: "Slovakia", SI: "Slovenia", SE: "Sweden", IS: "Iceland", NO: "Norway", CH: "Switzerland",
  JP: "Japan", KR: "South Korea", IN: "India", BR: "Brazil", MX: "Mexico", ZA: "South Africa",
  NG: "Nigeria", KE: "Kenya", TR: "Turkey", GE: "Georgia", MD: "Moldova", EU: "EU (multi-country)"
};

export function countryName(code: string): string {
  return COUNTRY_NAMES[code] || code;
}
