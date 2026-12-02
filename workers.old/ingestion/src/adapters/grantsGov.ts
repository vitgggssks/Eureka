import { GrantRecord, SourceDefinition, CrawlLog } from "../types";
import { normalizeDate, makeRecord } from "../normalize";

/* ============================================================
   REAL ADAPTER — Grants.gov official Search API.
   Requires GRANTS_GOV_API_KEY (https://open.gsa.gov/api/grants-api/).
   Without a key the API answers 401 Unauthorized — surfaced honestly.
   ============================================================ */

interface GrantsGovItem {
  id: string;
  number?: string;
  title?: string;
  agency?: string;
  agency_code?: string;
  posted_date?: string;
  close_date?: string | null;
  award_ceiling?: number | string | null;
  award_floor?: number | string | null;
  category_of_funding_activity?: string;
  cfda_number?: string;
}

export async function crawlGrantsGov(src: SourceDefinition, log: CrawlLog[]): Promise<GrantRecord[]> {
  const key = src.apiKeyEnv ? process.env[src.apiKeyEnv] : undefined;
  if (!key) {
    throw new Error(`Missing ${src.apiKeyEnv} env var. Grants.gov API requires a key (https://open.gsa.gov/api/grants-api/). Get a key, export ${src.apiKeyEnv}, and re-run.`);
  }
  const limit = src.limit || 20;
  log.push({ source: src.id, stage: "FETCH", at: new Date().toISOString(), ok: true, message: `POST ${src.url} (limit=${limit}, key provided)` });
  const res = await fetch(src.url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-Key": key },
    body: JSON.stringify({ rows_per_page: limit, page_number: 1, sort_by: "postedDateDesc" })
  });
  if (!res.ok) throw new Error(`Grants.gov responded ${res.status}: ${await res.text().then((t) => t.slice(0, 200))}`);
  const data = await res.json() as { data?: { grants_list?: GrantsGovItem[] } };
  const items = data.data?.grants_list || [];
  log.push({ source: src.id, stage: "EXTRACT", at: new Date().toISOString(), ok: true, message: `received ${items.length} opportunities`, count: items.length });

  const catMap: Record<string, string> = {
    "Education": "education", "Energy": "energy-environment", "Environment": "energy-environment",
    "Health": "health", "Agriculture": "agriculture", "Arts, Culture, Humanities": "culture",
    "Science and Technology and Other Research and Development": "research", "Employment, Labor and Training": "communal"
  };

  return items.map((it) => {
    const ceiling = typeof it.award_ceiling === "string" ? parseFloat(it.award_ceiling) : it.award_ceiling;
    const floor = typeof it.award_floor === "string" ? parseFloat(it.award_floor) : it.award_floor;
    return makeRecord({
      title: it.title?.trim() || `Grants.gov opportunity ${it.number || it.id}`,
      summary: it.agency ? `Federal funding opportunity administered by ${it.agency}.` : null,
      full_description: null, // detail endpoint provides full description — fetched on demand
      source_url: `https://www.grants.gov/search-results-detail/${it.id}`,
      application_url: `https://www.grants.gov/search-results-detail/${it.id}`,
      source_id: src.id,
      grant_type: "state",
      countries: ["US"],
      categories: [catMap[it.category_of_funding_activity || ""] || "state-public"],
      funding_min: isNaN(floor as number) ? null : floor,
      funding_max: isNaN(ceiling as number) ? null : ceiling,
      currency: ceiling != null || floor != null ? "USD" : null,
      published_at: normalizeDate(it.posted_date),
      deadline_at: normalizeDate(it.close_date ?? undefined),
      is_rolling: !it.close_date,
      legal_entities: [], // detailed eligibility requires the official synopsis
      industries: [], target_groups: [],
      extraction_confidence: 0.85
    });
  });
}
