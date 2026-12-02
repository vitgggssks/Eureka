import { GrantRecord, SourceDefinition, CrawlLog } from "../types";
import { normalizeDate, makeRecord } from "../normalize";

/* ============================================================
   REAL ADAPTER — Australian Research Council (ARC) Grants Data
   Portal public JSON:API (no key required).
   https://dataportal.arc.gov.au/NCGP/API/grants
   Returns ARC-funded research grants (Discovery, Linkage,
   Industrial Transformation, Centres of Excellence, …) with
   announced/current funding amounts and grant status (Active,
   Completed, etc.). Covers Australia + Oceania.

   Field mapping verified against the live API (2026-12).
   Amounts are in AUD. ARC grants are awarded research projects
   (funding_format "award_record") — they contribute to total
   funding volume but are not open application calls.
   ============================================================ */

interface ArcGrant {
  id: string;
  attributes: {
    code: string;
    "scheme-name"?: string | null;
    "funding-commencement-year"?: number | null;
    "current-admin-organisation"?: string | null;
    "grant-summary"?: string | null;
    "lead-investigator"?: string | null;
    "current-funding-amount"?: number | null;
    "announced-funding-amount"?: number | null;
    "grant-status"?: string | null;
    "primary-field-of-research"?: string | null;
    "anticipated-end-date"?: string | null;
  };
  links?: { self?: string };
}

interface ArcResponse {
  meta?: { total_size?: number; total_pages?: number };
  data?: ArcGrant[];
}

export async function crawlArcAustralia(src: SourceDefinition, log: CrawlLog[]): Promise<GrantRecord[]> {
  const base = "https://dataportal.arc.gov.au/NCGP/API/grants";
  const perpage = 100;
  const all: ArcGrant[] = [];
  // Filter to Active grants (currently funded) — keeps the dataset
  // relevant and bounded. Encoded filter: Active =>(status="Active")
  const filter = "Active%3D%3E(status%3D%22Active%22)";

  for (let page = 1; page <= 10; page++) {
    const url = `${base}?page%5Bnumber%5D=${page}&page%5Bsize%5D=${perpage}&filter=${filter}`;
    log.push({ source: src.id, stage: "FETCH", at: new Date().toISOString(), ok: true, message: `GET ${url.slice(0, 90)}… (page=${page})` });
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`ARC responded ${res.status}`);
    const data = await res.json() as ArcResponse;
    const hits = data.data || [];
    all.push(...hits);
    log.push({ source: src.id, stage: "EXTRACT", at: new Date().toISOString(), ok: true, message: `page ${page}: ${hits.length} grants`, count: hits.length });
    if (hits.length < perpage) break;
  }

  const records = all.map((g) => {
    const a = g.attributes;
    const amount = a["announced-funding-amount"] ?? a["current-funding-amount"] ?? null;
    const summary = a["grant-summary"] ? a["grant-summary"].replace(/\s+/g, " ").slice(0, 400) : null;
    const detailUrl = g.links?.self || `https://dataportal.arc.gov.au/NCGP/Web/Grant/Grants?grantId=${g.id}`;
    return makeRecord({
      title: a["scheme-name"] ? `${a["scheme-name"]} — ${a.code}` : `ARC ${a.code}`,
      summary,
      full_description: summary,
      source_url: detailUrl,
      application_url: detailUrl,
      source_id: src.id,
      grant_type: "state",
      countries: ["AU"],
      categories: src.categories || ["research"],
      funding_min: amount,
      funding_max: amount,
      currency: amount != null ? "AUD" : null,
      funding_format: "award_record", // awarded research project, not an open call
      published_at: normalizeDate(a["funding-commencement-year"] ? `${a["funding-commencement-year"]}-01-01` : null),
      deadline_at: null,
      is_rolling: false,
      legal_entities: ["University", "Research organization", "Company"],
      industries: [a["primary-field-of-research"] || "Research"],
      target_groups: ["Researchers"],
      extraction_confidence: 0.88 // structured official JSON:API
    });
  });

  log.push({ source: src.id, stage: "NORMALIZE", at: new Date().toISOString(), ok: true, message: `dates, amounts (AUD) normalized`, count: records.length });
  return records;
}
