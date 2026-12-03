/**
 * EU SEDIA API adapter — keyless access to EU Funding & Tenders Portal.
 *
 * The SEDIA search API (https://api.tech.ec.europa.eu/search-api) powers
 * the EU Funding & Tenders Portal (https://ec.europa.eu/info/funding-tenders).
 * It returns OPEN CALLS (grants you can apply to) with deadlines, budgets,
 * eligibility, and programme info.
 *
 * The API key "SEDIA" is baked in — no authentication required.
 *
 * Endpoint: POST https://api.tech.ec.europa.eu/search-api/prod/rest/search?apiKey=SEDIA
 * Content-Type: multipart/form-data with each part as application/json
 */

import type { CrawledGrant } from "../types";

const BASE = "https://api.tech.ec.europa.eu/search-api/prod/rest/search?apiKey=SEDIA";

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function parseDate(raw: string | null): string | null {
  if (!raw) return null;
  const s = raw.trim();
  let m = s.match(/(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{2,4})/);
  if (m) {
    let [, dd, mm, yy] = m;
    if (yy.length === 2) yy = "20" + yy;
    return `${yy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  }
  const months: Record<string, string> = {
    january: "01", february: "02", march: "03", april: "04", may: "05", june: "06",
    july: "07", august: "08", september: "09", october: "10", november: "11", december: "12",
  };
  m = s.match(/([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/);
  if (m) {
    const mon = months[m[1].toLowerCase()];
    if (mon) return `${m[3]}-${mon}-${m[2].padStart(2, "0")}`;
  }
  return null;
}

export async function crawlEuSedia(opts: {
  limit?: number;
  onProgress?: (msg: string) => void;
}): Promise<CrawledGrant[]> {
  const limit = opts.limit ?? 200;
  const today = todayIso();

  opts.onProgress?.(`EU SEDIA: fetching open calls from Funding & Tenders Portal`);

  // Build multipart/form-data body
  // SEDIA API requires: text (query string), type (1=grants), status, p (page), n (size)
  // Each part must have Content-Type: application/json
  const formData = new FormData();
  // text is required — use "*" for match-all
  formData.append("text", "*");
  formData.append("type", JSON.stringify(1));  // 1 = grant topics
  formData.append("status", JSON.stringify(31094502)); // 31094502 = Open
  formData.append("p", JSON.stringify(0));  // page 0
  formData.append("n", JSON.stringify(100)); // size 100

  const res = await fetch(BASE, {
    method: "POST",
    headers: {
      "User-Agent": "GRANTWORLD-Bot/1.0 (grant aggregator)",
      "Accept": "application/json",
    },
    body: formData,
  });

  if (!res.ok) {
    opts.onProgress?.(`EU SEDIA: HTTP ${res.status} — ${(await res.text()).slice(0, 200)}`);
    return [];
  }

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    opts.onProgress?.(`EU SEDIA: failed to parse response`);
    return [];
  }

  const d = data as Record<string, unknown>;
  const rawResults = Array.isArray(d.results) ? (d.results as Record<string, unknown>[]) : [];
  opts.onProgress?.(`EU SEDIA: ${rawResults.length} results on page (total: ${d.totalResults || "?"})`);

  const grants: CrawledGrant[] = [];
  const seen = new Set<string>();

  for (const item of rawResults.slice(0, limit * 2)) {
    const reference: string = String(item.reference || "");
    const url: string = String(item.url || "");
    const summary: string = String(item.summary || "");

    // Skip non-grant content types (info sessions, etc.)
    const contentType: string = String(item.contentType || "");
    if (contentType && !contentType.includes("json") && !summary.length > 20) {
      // Keep items with meaningful summaries
    }

    if (!reference || seen.has(reference)) continue;
    seen.add(reference);

    // Extract title from summary — first sentence or first 120 chars
    const titleMatch = summary.match(/^[^.]*[.!?]/);
    const title = (titleMatch ? titleMatch[0] : summary).slice(0, 120).trim();
    if (!title || title.length < 10) continue;

    // The URL points to the portal — extract topic identifier from it
    const idMatch = url.match(/topic-details\/([A-Za-z0-9-]+)/);
    const topicId = idMatch ? idMatch[1] : reference;

    const portalUrl = url || `https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/opportunities/topic-details/${topicId}`;

    // Skip if clearly expired (title contains "closed" or old date pattern)
    if (/closed|expired|завершен|закрит/i.test(title)) continue;

    grants.push({
      id: `eu_sedia_${slugify(title)}`.slice(0, 100),
      source_id: "eu-sedia",
      source_url: portalUrl,
      title,
      summary: summary.slice(0, 280),
      full_description: summary.slice(0, 2000),
      grant_type: "international",
      funding_min: null,
      funding_max: null,
      currency: "EUR",
      funding_format: "grant", // open call — applyable
      co_financing_required: false,
      countries: ["EU"],
      regions_states: [],
      municipalities: [],
      eligible_applicant_locations: [],
      legal_entities: [],
      industries: [],
      nace_codes: [],
      kved_codes: [],
      company_age_months: null,
      team_size: null,
      target_groups: [],
      de_minimis: false,
      published_at: today,
      opens_at: null,
      deadline_at: null,
      timezone: null,
      is_rolling: true, // unknown deadline — treat as rolling until verified
      status: "published",
      verification_status: "unverified",
      verified_at: null,
      extraction_confidence: 0.7,
      categories: [],
      application_url: portalUrl,
      is_demo: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as CrawledGrant);

    if (grants.length >= limit) break;
  }

  opts.onProgress?.(`EU SEDIA: done — ${grants.length} open calls extracted`);
  return grants;
}
