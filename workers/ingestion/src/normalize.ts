import { GrantRecord } from "./types";

/* ============================================================
   Normalization stage: dates, amounts, currencies, countries.
   Pure functions — unit-tested in tests/normalize.test.ts.
   ============================================================ */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;

export function normalizeDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = String(raw).trim();
  if (ISO_DATE.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

const CURRENCY_SYMBOLS: Record<string, string> = { "€": "EUR", "$": "USD", "£": "GBP", "₴": "UAH", "zł": "PLN" };
const CURRENCY_WORDS = /\b(usd|eur|dollars?|euros?|uah|hryvnias?|pln|gbp|pounds?)\b/i;

/** Parses "€1.5 million", "$250,000", "up to 2 million USD" → { amount, currency }. */
export function parseAmount(text: string): { amount: number; currency: string | null } | null {
  if (!text) return null;
  const t = text.toLowerCase();
  const numMatch = t.match(/([\d][\d.,]*)\s*(k\b|thousand|million|mln|bn|billion)?/);
  if (!numMatch) return null;
  let num = parseFloat(numMatch[1].replace(/[,\s]/g, ""));
  if (isNaN(num)) return null;
  const mult = numMatch[2] ? (/billion|bn/.test(numMatch[2]) ? 1e9 : /million|mln/.test(numMatch[2]) ? 1e6 : 1e3) : 1;
  num *= mult;
  let currency: string | null = null;
  for (const [sym, code] of Object.entries(CURRENCY_SYMBOLS)) {
    if (text.includes(sym)) { currency = code; break; }
  }
  if (!currency) {
    const w = t.match(CURRENCY_WORDS);
    if (w) currency = w[1].toUpperCase().replace(/DOLLARS?/, "USD").replace(/EUROS?/, "EUR").replace(/HRYVNIAS?/, "UAH").replace(/POUNDS?/, "GBP");
  }
  return { amount: num, currency };
}

const COUNTRY_PATTERNS: Array<[RegExp, string]> = [
  [/\b(u\.?s\.?|united states|usa)\b/i, "US"],
  [/\bukraine|ukrainian\b/i, "UA"],
  [/\bgermany|german\b/i, "DE"],
  [/\bpoland|polish\b/i, "PL"],
  [/\bunited kingdom|britain|uk\b/i, "GB"],
  [/\bcanada\b/i, "CA"],
  [/\beuropean union|\beu\b/i, "EU"],
  [/\bafrica(n)?\b/i, "*"],
  [/\bglobal|international|worldwide\b/i, "*"]
];

export function detectCountries(text: string, fallback: string[] = []): string[] {
  for (const [re, code] of COUNTRY_PATTERNS) {
    if (re.test(text)) return code === "*" ? Array.from(new Set(["*", ...fallback])) : Array.from(new Set([code, ...fallback]));
  }
  return fallback;
}

export function makeRecord(partial: Partial<GrantRecord> & { title: string; source_url: string; source_id: string }): GrantRecord {
  return {
    summary: partial.summary ?? null,
    full_description: partial.full_description ?? null,
    application_url: partial.application_url ?? null,
    grant_type: partial.grant_type ?? "state",
    countries: partial.countries ?? [],
    categories: partial.categories ?? [],
    funding_min: partial.funding_min ?? null,
    funding_max: partial.funding_max ?? null,
    currency: partial.currency ?? null,
    funding_format: partial.funding_format ?? "grant",
    published_at: partial.published_at ?? null,
    deadline_at: partial.deadline_at ?? null,
    is_rolling: partial.is_rolling ?? (partial.deadline_at ? false : true),
    legal_entities: partial.legal_entities ?? [],
    industries: partial.industries ?? [],
    target_groups: partial.target_groups ?? [],
    extraction_confidence: partial.extraction_confidence ?? 0.5,
    title: partial.title,
    source_url: partial.source_url,
    source_id: partial.source_id
  };
}
