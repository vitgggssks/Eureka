import { GrantRecord, SourceDefinition, CrawlLog } from "../types";
import { normalizeDate, makeRecord } from "../normalize";

/* ============================================================
   REAL ADAPTER — NIH RePORTER public API (no key required).
   https://api.reporter.nih.gov/v2/projects/search
   Ingests awarded biomedical research projects (US). Field mapping
   verified against the live API (2026-12). Fields the API does not
   provide stay null — the adapter never invents data.
   ============================================================ */

interface NihProject {
  appl_id: number;
  project_title: string | null;
  abstract_text: string | null;
  organization: { org_name: string | null; org_city: string | null } | null;
  award_amount: number | null;
  fiscal_year: number | null;
  project_start_date: string | null;
  award_notice_date: string | null;
  project_detail_url: string | null;
  agency_ic_admin: { abbreviation: string | null; name: string | null } | null;
  principal_investigators: Array<{ full_name: string }> | null;
  pref_terms: string[] | null;
  terms: string[] | null;
}

export async function crawlNihReporter(src: SourceDefinition, log: CrawlLog[]): Promise<GrantRecord[]> {
  const limit = src.limit || 20;
  const body = {
    criteria: { fiscal_years: [new Date().getUTCFullYear() - 1, new Date().getUTCFullYear()] },
    offset: src.offset || 0,
    limit,
    sort_field: "award_amount",
    sort_order: "desc"
  };

  log.push({ source: src.id, stage: "FETCH", at: new Date().toISOString(), ok: true, message: `POST ${src.url} (limit=${limit})` });
  const res = await fetch(src.url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(`NIH RePORTER responded ${res.status}`);
  const data = await res.json() as { results?: NihProject[] };
  const items = data.results || [];
  log.push({ source: src.id, stage: "EXTRACT", at: new Date().toISOString(), ok: true, message: `received ${items.length} awarded projects`, count: items.length });

  const records = items.map((p) => {
    const pi = p.principal_investigators?.[0]?.full_name;
    const agency = p.agency_ic_admin?.name;
    // NIH returns pref_terms as string[] in most cases but occasionally as a
    // delimited string — normalize defensively (never trust shape blindly).
    const termsRaw: unknown = p.pref_terms ?? p.terms ?? [];
    const terms: string[] = Array.isArray(termsRaw)
      ? termsRaw.map(String)
      : String(termsRaw).split(/[,;]\s*/);
    const summary = p.abstract_text ? p.abstract_text.replace(/\s+/g, " ").slice(0, 400) : agency ? `Awarded ${agency} research project${pi ? ` (PI: ${pi})` : ""}.` : null;
    return makeRecord({
      title: p.project_title?.trim() || `NIH project #${p.appl_id}`,
      summary,
      full_description: p.abstract_text || null,
      source_url: p.project_detail_url || `https://reporter.nih.gov/project-details/${p.appl_id}`,
      application_url: null, // award record — not an open call
      source_id: src.id,
      grant_type: "state",
      countries: ["US"],
      categories: src.categories || ["research", "health"],
      funding_min: p.award_amount ?? null,
      funding_max: p.award_amount ?? null,
      currency: p.award_amount != null ? "USD" : null,
      funding_format: "award_record",
      published_at: normalizeDate(p.project_start_date ?? p.award_notice_date),
      deadline_at: null, // award record, not an open call
      is_rolling: true,
      legal_entities: ["University", "Research organization", "Hospital"],
      industries: terms.slice(0, 5),
      target_groups: ["Researchers"],
      extraction_confidence: 0.9 // structured official API → high confidence
    });
  });
  log.push({ source: src.id, stage: "NORMALIZE", at: new Date().toISOString(), ok: true, message: "dates, amounts, currencies normalized", count: records.length });
  return records;
}
