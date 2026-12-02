import { GrantRecord, SourceDefinition, CrawlLog } from "../types";
import { normalizeDate, makeRecord } from "../normalize";

/* ============================================================
   REAL ADAPTER — USAspending.gov Search API (KEYLESS).
   https://api.usaspending.gov/api/v2/search/spending_by_award/
   No API key required. Returns federal grant awards (award_record
   register, not open calls) with award amount, recipient, agency,
   dates. Used to broaden the US funded-project index.
   ============================================================ */

interface USAspendingHit {
  internal_id?: number;
  "Award ID"?: string;
  "Award Amount"?: number | string;
  "Recipient Name"?: string;
  "Description"?: string;
  "Awarding Agency"?: string;
  "Awarding Sub Agency"?: string;
  "Start Date"?: string;
  "End Date"?: string;
  "Awarding Agency Code"?: string;
  "Awarding Sub Agency Code"?: string;
}

interface USAspendingResponse {
  results?: USAspendingHit[];
  page_metadata?: { count?: number; page?: number };
}

export async function crawlUsaspending(src: SourceDefinition, log: CrawlLog[]): Promise<GrantRecord[]> {
  const limit = src.limit || 50;
  const page = src.offset || 1;
  log.push({ source: src.id, stage: "FETCH", at: new Date().toISOString(), ok: true, message: `POST ${src.url} (page=${page}, rows=${limit}, keyless)` });

  const res = await fetch(src.url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      filters: {
        award_type_codes: ["02", "03", "04", "05"],
        time_period: [{ start_date: "2025-01-01", end_date: "2026-12-31" }]
      },
      fields: ["Award ID", "Award Amount", "Recipient Name", "Description", "Awarding Agency", "Awarding Sub Agency", "Start Date", "End Date", "Awarding Agency Code"],
      limit,
      page,
      sort: "Award Amount",
      order: "desc"
    })
  });
  if (!res.ok) throw new Error(`USAspending responded ${res.status}: ${(await res.text().then((t) => t.slice(0, 200)))}`);
  const data = (await res.json()) as USAspendingResponse;
  const hits = data.results || [];
  log.push({ source: src.id, stage: "EXTRACT", at: new Date().toISOString(), ok: true, message: `received ${hits.length} awards`, count: hits.length });

  return hits.map((it) => {
    const amount = it["Award Amount"] != null ? Number(it["Award Amount"]) : null;
    const agency = it["Awarding Agency"] || "";
    const subAgency = it["Awarding Sub Agency"] || "";
    return makeRecord({
      title: it["Description"]?.trim() || `USAspending award ${it["Award ID"] || ""}`,
      summary: agency ? `Federal grant award administered by ${agency}${subAgency ? ` / ${subAgency}` : ""}.` : null,
      full_description: null,
      source_url: `https://www.usaspending.gov/awards/${it["internal_id"] || it["Award ID"] || ""}`,
      application_url: `https://www.usaspending.gov/awards/${it["internal_id"] || it["Award ID"] || ""}`,
      source_id: src.id,
      grant_type: "state",
      countries: ["US"],
      categories: ["state-public"],
      funding_min: amount != null ? amount : null,
      funding_max: amount != null ? amount : null,
      currency: "USD",
      funding_format: "award_record",
      published_at: normalizeDate(it["Start Date"]) || new Date().toISOString().slice(0, 10),
      deadline_at: null,
      is_rolling: false,
      legal_entities: it["Recipient Name"] ? [it["Recipient Name"]] : [],
      industries: [],
      target_groups: [],
      extraction_confidence: 0.85
    });
  });
}
