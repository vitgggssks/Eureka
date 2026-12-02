import { GrantRecord, SourceDefinition, CrawlLog } from "../types";
import { normalizeDate, makeRecord } from "../normalize";

/* ============================================================
   REAL ADAPTER — OpenAIRE public project search (EU & national
   funded research projects across Europe and beyond).
   https://api.openaire.eu/search/projects (keyless, verified live).
   Provides title, summary, dates, total cost and funder with
   jurisdiction — multi-country EU source.
   ============================================================ */

interface OaValue { $?: string | number }
interface OaProject {
  title?: OaValue;
  summary?: OaValue;
  keywords?: OaValue;
  startdate?: OaValue;
  enddate?: OaValue;
  totalcost?: OaValue;
  fundedamount?: OaValue;
  fundingtree?: {
    funder?: { name?: OaValue; jurisdiction?: OaValue };
  } | null;
}

function v(x?: OaValue): string | null {
  if (!x || x.$ === undefined || x.$ === null) return null;
  return String(x.$);
}

export async function crawlOpenAire(src: SourceDefinition, log: CrawlLog[]): Promise<GrantRecord[]> {
  const limit = src.limit || 15;
  const keyword = src.keyword || "research";
  const url = `${src.url}?keywords=${encodeURIComponent(keyword)}&size=${limit}&page=${src.page || 1}&format=json`;

  log.push({ source: src.id, stage: "FETCH", at: new Date().toISOString(), ok: true, message: `GET ${url}` });
  const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "GrantWorldIngestion/0.1" } });
  if (!res.ok) throw new Error(`OpenAIRE responded ${res.status}`);
  const raw = await res.json() as {
    response?: { results?: { result?: Array<{
      header?: { "dri:objIdentifier"?: OaValue };
      metadata?: { "oaf:entity"?: { "oaf:project"?: OaProject } };
    }> } };
  };
  const items = raw.response?.results?.result || [];
  log.push({ source: src.id, stage: "EXTRACT", at: new Date().toISOString(), ok: true, message: `received ${items.length} funded projects`, count: items.length });

  const records: GrantRecord[] = [];
  for (const item of items) {
    const objId = v(item.header?.["dri:objIdentifier"]);
    const p = item.metadata?.["oaf:entity"]?.["oaf:project"];
    if (!objId || !p) continue;
    const title = v(p.title);
    if (!title) continue;

    const funder = v(p.fundingtree?.funder?.name);
    const jurisdiction = v(p.fundingtree?.funder?.jurisdiction);
    const cost = v(p.totalcost) ?? v(p.fundedamount);
    const parsed = cost ? Number(cost.replace(/[^\d.]/g, "")) : NaN;
    const amount = !isNaN(parsed) && parsed > 0 ? parsed : null; // 0 = not published
    const country = jurisdiction && /^[A-Z]{2}$/.test(jurisdiction) && jurisdiction !== "EU" ? jurisdiction : "EU";

    records.push(makeRecord({
      title,
      summary: (funder ? `${funder} funded project. ` : "") + (v(p.summary) || "").replace(/\s+/g, " ").slice(0, 380) || null,
      full_description: v(p.summary) || null,
      source_url: `https://openaire.eu/search/project?id=${encodeURIComponent(objId)}`,
      application_url: null,
      source_id: src.id,
      grant_type: "international",
      countries: [country],
      categories: src.categories || ["research", "international"],
      funding_min: amount != null && !isNaN(amount) ? amount : null,
      funding_max: amount != null && !isNaN(amount) ? amount : null,
      currency: amount != null ? "EUR" : null,
      funding_format: "award_record",
      published_at: normalizeDate(v(p.startdate)),
      deadline_at: null,
      is_rolling: true, // award record
      legal_entities: ["University", "Research organization", "Company"],
      industries: v(p.keywords) ? [v(p.keywords)!] : [],
      target_groups: ["Researchers", "Consortia"],
      extraction_confidence: 0.85
    }));
  }
  log.push({ source: src.id, stage: "NORMALIZE", at: new Date().toISOString(), ok: true, message: "EU dates/amounts/countries normalized", count: records.length });
  return records;
}
