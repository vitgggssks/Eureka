import { GrantRecord, SourceDefinition, CrawlLog } from "../types";
import { normalizeDate, makeRecord } from "../normalize";

/* ============================================================
   REAL ADAPTER — Grants.gov official Search2 REST API (KEYLESS).
   https://api.grants.gov/v1/api/search2
   No API key required. Returns posted/forecasted federal funding
   opportunities with id, number, title, agency, open/close dates.
   Pagination via startRecordNum + rows.
   fetchOpportunity (budget detail) backend is intermittently down,
   so budget fields are left null — titles/dates/agency are real.
   ============================================================ */

interface GrantsGovItem {
  id: string;
  number?: string;
  title?: string;
  agency?: string;
  agencyCode?: string;
  openDate?: string;
  closeDate?: string;
  oppStatus?: string;
  docType?: string;
  cfdaList?: string[];
}

interface Search2Response {
  errorcode?: number;
  msg?: string;
  data?: {
    searchParams?: Record<string, unknown>;
    hitCount?: number;
    startRecord?: number;
    oppHits?: GrantsGovItem[];
  };
}

/** Date format from search2: MM/DD/YYYY. */
function parseGgDate(d?: string): string | null {
  if (!d) return null;
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(d.trim());
  if (!m) return null;
  const month = parseInt(m[1], 10) - 1;
  if (month < 0 || month > 11) return null;
  const day = parseInt(m[2], 10);
  const year = parseInt(m[3], 10);
  if (day < 1 || day > 31) return null;
  const iso = new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
  return iso;
}

export async function crawlGrantsGov(src: SourceDefinition, log: CrawlLog[]): Promise<GrantRecord[]> {
  const limit = src.limit || 50;
  const offset = src.offset || 0;
  log.push({ source: src.id, stage: "FETCH", at: new Date().toISOString(), ok: true, message: `POST ${src.url} (offset=${offset}, rows=${limit}, keyless)` });

  const res = await fetch(src.url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ oppStatuses: "posted", rows: limit, startRecordNum: offset })
  });
  if (!res.ok) throw new Error(`Grants.gov responded ${res.status}: ${(await res.text().then((t) => t.slice(0, 200)))}`);
  const json = (await res.json()) as Search2Response;
  const hits = json.data?.oppHits || [];
  log.push({ source: src.id, stage: "EXTRACT", at: new Date().toISOString(), ok: true, message: `received ${hits.length} posted opportunities (hitCount=${json.data?.hitCount})`, count: hits.length });

  // Map CFDA program numbers to broad categories.
  const catByCfda: Record<string, string> = {
    "10.579": "agriculture", "10.419": "agriculture", "93.501": "health",
    "93.575": "health", "93.103": "health", "93.326": "research",
    "93.415": "research", "19.040": "state-public", "17.027": "education",
    "17.027": "education", "17.518": "education", "47.070": "science-technology",
    "15.112": "science-technology", "66.814": "energy-environment",
    "81.042": "energy-environment", "89.013": "culture", "15.041": "communal"
  };

  return hits.map((it) => {
    const cfda = it.cfdaList?.[0] || "";
    const category = catByCfda[cfda] || "state-public";
    const closeIso = parseGgDate(it.closeDate);
    return makeRecord({
      title: it.title?.trim() || `Grants.gov opportunity ${it.number || it.id}`,
      summary: it.agency ? `Federal funding opportunity administered by ${it.agency}.` : null,
      full_description: null,
      source_url: `https://www.grants.gov/search-results-detail/${it.id}`,
      application_url: `https://www.grants.gov/search-results-detail/${it.id}`,
      source_id: src.id,
      grant_type: "state",
      countries: ["US"],
      categories: [category],
      funding_min: null,
      funding_max: null,
      currency: "USD",
      published_at: parseGgDate(it.openDate) || new Date().toISOString().slice(0, 10),
      deadline_at: closeIso,
      // Posted with no close date = rolling. Posted with a future close = fixed.
      is_rolling: !closeIso,
      legal_entities: [],
      industries: [],
      target_groups: [],
      extraction_confidence: 0.85
    });
  });
}
