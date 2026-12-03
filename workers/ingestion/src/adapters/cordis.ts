/**
 * CORDIS API adapter — keyless access to EU research funding project data.
 *
 * CORDIS (https://cordis.europa.eu) is the European Commission's research
 * results database, covering Horizon Europe, Horizon 2020, and earlier
 * framework programmes. It exposes a public JSON API at:
 *
 *   GET https://cordis.europa.eu/api/search/results
 *
 * No API key required. Returns project records with funding amounts,
 * coordinator, programme, dates, and objective.
 *
 * Note: CORDIS records are AWARDED projects (already-funded), so they
 * use funding_format: "award_record" and are NOT shown in the public
 * applyable catalog — they serve as the funding-volume index.
 */

import type { CrawledGrant } from "../types";

const BASE = "https://cordis.europa.eu";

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

function countryFromCode(code: string): string {
  // Map ISO-2 to name if needed — CORDIS uses ISO-2 codes
  const map: Record<string, string> = {
    DE: "DE", FR: "FR", GB: "GB", IT: "IT", ES: "ES", NL: "NL", BE: "BE", AT: "AT",
    SE: "SE", NO: "NO", DK: "DK", FI: "FI", IE: "IE", PT: "PT", PL: "PL", CZ: "CZ",
    GR: "GR", RO: "RO", HU: "HU", UA: "UA", CH: "CH", IS: "IS", EE: "EE", LV: "LV",
    LT: "LT", SK: "SK", BG: "BG", RS: "RS", HR: "HR", SI: "SI", AL: "AL", MD: "MD",
    MK: "MK", BA: "BA", ME: "ME", BY: "BY", GE: "GE", AM: "AM", AZ: "AZ", TR: "TR",
  };
  return map[code] || code;
}

export async function crawlCordis(opts: {
  limit?: number;
  onProgress?: (msg: string) => void;
}): Promise<CrawledGrant[]> {
  const limit = opts.limit ?? 200;

  // CORDIS API: GET /api/search/results
  // Query params: contenttype=project, p=0 (page), n=100 (size)
  const url = `${BASE}/api/search/results?contenttype=project&p=0&n=${Math.min(100, limit)}`;

  opts.onProgress?.(`CORDIS: fetching ${url}`);

  const res = await fetch(url, {
    headers: {
      "User-Agent": "GRANTWORLD-Bot/1.0 (grant aggregator)",
      "Accept": "application/json",
    },
  });

  if (!res.ok) {
    opts.onProgress?.(`CORDIS: HTTP ${res.status}`);
    return [];
  }

  const data = await res.json();
  // Response: { status: true, payload: { results: [...], total: N } }
  const payload = data.payload || {};
  const rawItems = payload.results || [];

  // Filter to English-language items and deduplicate by rcn/id
  const seenRcn = new Set<string>();
  const items: typeof rawItems = [];
  for (const item of rawItems) {
    const rcn = item.rcn || item.relatedProjectRcn || item.id || "";
    const lang = item.language || "en";
    if (lang !== "en") continue; // keep only English
    if (seenRcn.has(rcn)) continue; // skip language variants
    seenRcn.add(rcn);
    items.push(item);
  }

  const results: CrawledGrant[] = [];
  for (const item of items.slice(0, limit)) {
    const title: string = item.title || "CORDIS project";
    const rcn: string = item.rcn || item.id || "";
    const acronym: string = item.relatedProjectAcronym || item.acronym || "";
    const fullTitle = acronym ? `${acronym}: ${title}` : title;

    const totalCost: number = Number(item.totalCost) || 0;
    const ecContrib: number = Number(item.ecMaxContribution) || totalCost;

    const startDate: string | null = item.startDate || item.lastUpdateDate || null;
    const endDate: string | null = item.endDate || null;

    const programmeArr: Array<{ code: string; title: string }> = Array.isArray(item.programme) ? item.programme : [];
    const programme: string = programmeArr[0]?.code || item.programme || item.frameworkProgramme || "EU Research";
    const org: string = item.organization?.legalName || item.organization?.shortName || "";
    const orgCountry: string = item.organization?.country ? countryFromCode(item.organization.country) : "EU";

    const keywords: string = item.keywords || "";
    const objective: string = item.objective || item.description || item.teaser || "";

    results.push({
      id: `cordis_${slugify(fullTitle)}`.slice(0, 100),
      source_id: "cordis",
      source_url: `${BASE}/project/rcn-${rcn}`,
      title: fullTitle,
      summary: objective.slice(0, 280) || fullTitle,
      full_description: objective.slice(0, 2000),
      grant_type: "international",
      funding_min: ecContrib > 0 ? Math.round(ecContrib * 1.09) : 0,
      funding_max: ecContrib > 0 ? Math.round(ecContrib * 1.09) : 0,
      currency: "EUR",
      funding_format: "award_record", // awarded — not an open call
      co_financing_required: false,
      countries: [orgCountry],
      regions_states: [],
      municipalities: [],
      eligible_applicant_locations: [],
      legal_entities: [],
      industries: keywords ? keywords.split(/[|,]/).map((k) => k.trim()).filter(Boolean) : [],
      nace_codes: [],
      kved_codes: [],
      company_age_months: null,
      team_size: null,
      target_groups: [],
      de_minimis: false,
      published_at: startDate || todayIso(),
      opens_at: startDate,
      deadline_at: null,
      timezone: null,
      is_rolling: false,
      status: "published",
      verification_status: "verified",
      verified_at: todayIso(),
      extraction_confidence: 0.9,
      categories: [programme.split(".")[0].toLowerCase()],
      application_url: `${BASE}/project/rcn-${rcn}`,
      is_demo: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as CrawledGrant);
  }

  opts.onProgress?.(`CORDIS: done — ${results.length} projects extracted`);
  return results;
}
