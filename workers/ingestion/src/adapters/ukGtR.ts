import { GrantRecord, SourceDefinition, CrawlLog } from "../types";
import { normalizeDate, makeRecord } from "../normalize";

/* ============================================================
   REAL ADAPTER — UK Gateway to Research (GtR), UKRI public API.
   https://gtr.ukri.org/gtr/api  (keyless, verified live 2026-12)
   Ingests UK research grant records. Field mapping verified against
   live API: flat fields title / abstractText / start / end / status.
   ============================================================ */

interface GtrProject {
  id: string;
  title?: string;
  abstractText?: string;
  potentialImpact?: string;
  start?: string | number;
  end?: string | number;
  status?: string;
  grantCategory?: string;
  leadFunder?: { name?: string } | null;
  links?: { link?: Array<{ href: string; rel: string }> } | null;
}

export async function crawlUkGtr(src: SourceDefinition, log: CrawlLog[]): Promise<GrantRecord[]> {
  const limit = src.limit || 15;
  const q = encodeURIComponent(src.keyword || "research");
  const url = `${src.url}?q=${q}&max=${limit}&page=${src.page || 1}`;

  log.push({ source: src.id, stage: "FETCH", at: new Date().toISOString(), ok: true, message: `GET ${url}` });
  const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "GrantWorldIngestion/0.1" } });
  if (!res.ok) throw new Error(`GtR responded ${res.status}`);
  const data = await res.json() as { project?: GtrProject[] };
  const items = data.project || [];
  log.push({ source: src.id, stage: "EXTRACT", at: new Date().toISOString(), ok: true, message: `received ${items.length} UK research grants`, count: items.length });

  const records = items.map((p) => {
    const summary = p.abstractText
      ? p.abstractText.replace(/\s+/g, " ").slice(0, 400)
      : p.leadFunder?.name ? `UKRI-funded research project (${p.leadFunder.name}).` : null;
    return makeRecord({
      title: p.title?.trim() || `UKRI grant ${p.id.slice(0, 8)}`,
      summary,
      full_description: [p.abstractText, p.potentialImpact ? `Potential impact: ${p.potentialImpact}` : null].filter(Boolean).join("\n\n") || null,
      source_url: `https://gtr.ukri.org/projects?ref=${p.id}`,
      application_url: null,
      source_id: src.id,
      grant_type: "state",
      countries: ["GB"],
      categories: src.categories || ["research"],
      funding_min: null, // amount lives on the linked fund record; not invented
      funding_max: null,
      currency: p.grantCategory ? "GBP" : null,
      funding_format: "award_record",
      published_at: normalizeDate(String(p.start ?? "") || null),
      deadline_at: null,
      is_rolling: true, // award record, not an open call
      legal_entities: ["University", "Research organization"],
      industries: p.grantCategory ? [p.grantCategory] : [],
      target_groups: ["Researchers"],
      extraction_confidence: 0.85
    });
  });
  log.push({ source: src.id, stage: "NORMALIZE", at: new Date().toISOString(), ok: true, message: "UK dates/categories normalized", count: records.length });
  return records;
}
