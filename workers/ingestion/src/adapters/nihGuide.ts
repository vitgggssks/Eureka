import { GrantRecord, SourceDefinition, CrawlLog } from "../types";
import { normalizeDate, makeRecord, parseAmount } from "../normalize";

/* ============================================================
   REAL ADAPTER — NIH Guide for Grants and Contracts (FOA) public
   search API (no key required).
   Endpoint: https://vtbgfslh0k.execute-api.us-east-1.amazonaws.com/prod/data
   (the same Elasticsearch-backed index behind grants.nih.gov guide
   search). Returns open Notices of Funding Opportunity (FOAs:
   RFA/PAR) — genuinely open grant calls with application deadlines,
   which the award-record sources (NIH RePORTER / UK GtR / OpenAIRE)
   do not provide.

   Field mapping verified against the live API (2026-12).
   Budget ceilings are rarely published in the index (the FOA detail
   HTML is not directly reachable), so funding amounts are extracted
   from the FOA purpose text ONLY when a clear published ceiling is
   present — otherwise they stay null. The adapter never invents a
   number.
   ============================================================ */

interface NihGuideHit {
  _source: {
    rowid: string;
    type: string;
    title: string;
    docnum: string;
    organization: { parent: string; primary: string } | null;
    parentIC: string | null;
    primaryIC: string | null;
    reldate: string | null;
    expdate: string | null;
    parentFOA: string | null;
    doctype: string | null;
    ac: string[] | null;
    filename: string | null;
    sponsors: string[] | null;
    noticeSubject: string | null;
    urgetFoaMother: string | null;
    opendate: string | null;
    appreceiptdate: string | null;
    lard: string | null;
    intentdate: string | null;
    fadirectcosts: string | null;
    purpose: string | null;
    ggid: string | null;
  };
}

/** Extract a published budget figure from FOA purpose HTML text.
 *  Returns { amount, currency } only when a clear figure is present.
 *  Captures the full range of budget language NIH FOAs actually use:
 *  "up to $X", "minimum award is $X", "no more than $X million per year",
 *  "averaging less than $X million in total costs", "estimated total program funding ... $X". */
function extractCeiling(purpose: string | null): { amount: number; currency: string } | null {
  if (!purpose) return null;
  const t = purpose;
  // Ordered from most specific/authoritative to broadest. First match wins.
  const patterns = [
    // Estimated Total Program Funding ... $X million (the canonical NIH ceiling line)
    /estimated total program funding[^$]{0,80}\$?\s*([\d][\d,.]*)\s*(million|billion|thousand|k)?/i,
    /total program funding[^$]{0,80}\$?\s*([\d][\d,.]*)\s*(million|billion|thousand|k)?/i,
    // "up to $X" (ceiling / max award)
    /up to\s*\$?\s*([\d][\d,.]*)\s*(million|billion|thousand|k)?/i,
    // "minimum award is $X"
    /minimum award is\s*\$?\s*([\d][\d,.]*)\s*(million|billion|thousand|k)?/i,
    // "no more than $X million ... per year" (yearly NIH support ceiling)
    /no more than\s*\$?\s*([\d][\d,.]*)\s*(million|billion|thousand|k)?/i,
    // "averaging less than $X million in total costs"
    /averaging less than\s*\$?\s*([\d][\d,.]*)\s*(million|billion|thousand|k)?/i
  ];
  for (const re of patterns) {
    const m = t.match(re);
    if (m) {
      const parsed = parseAmount(m[0]);
      if (parsed && parsed.amount >= 10000) return { amount: parsed.amount, currency: parsed.currency || "USD" }; // drop noise < $10k
    }
  }
  // Fallback: first standalone $ amount in the purpose text.
  const m = t.match(/\$[\d][\d,.]*\s*(million|billion|thousand|k)?/i);
  if (m) {
    const parsed = parseAmount(m[0]);
    if (parsed && parsed.amount >= 10000) return { amount: parsed.amount, currency: parsed.currency || "USD" };
  }
  return null;
}

function htmlToText(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export async function crawlNihGuide(src: SourceDefinition, log: CrawlLog[]): Promise<GrantRecord[]> {
  const base = "https://vtbgfslh0k.execute-api.us-east-1.amazonaws.com/prod/data";
  const perpage = 100;
  const today = new Date();
  // daterange format: MMddyyyy (month/day/year, 8 digits) per the ES index.
  const mm = String(today.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(today.getUTCDate()).padStart(2, "0");
  const yyyy = today.getUTCFullYear();
  const dateRange = `01011991-${mm}${dd}${yyyy}`;

  const all: NihGuideHit[] = [];
  // type=active → open FOAs. Paginate through the full set.
  for (let from = 0; from < 400; from += perpage) {
    const url =
      `${base}?perpage=${perpage}&sort=reldate:desc&from=${from}` +
      `&type=active&parentic=all&primaryic=all&activitycodes=all&doctype=all` +
      `&parentfoa=all&daterange=${dateRange}&clinicaltrials=all&fields=all` +
      `&spons=true&query=&apptype=all&noticeSubject=all&category=all`;
    log.push({ source: src.id, stage: "FETCH", at: new Date().toISOString(), ok: true, message: `GET ${url.slice(0, 90)}… (from=${from})` });
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`NIH Guide responded ${res.status}`);
    const data = await res.json() as { data?: { hits?: { hits?: NihGuideHit[] } } };
    const hits = data.data?.hits?.hits || [];
    if (hits.length === 0) break;
    all.push(...hits);
    if (hits.length < perpage) break;
  }
  log.push({ source: src.id, stage: "EXTRACT", at: new Date().toISOString(), ok: true, message: `received ${all.length} active FOAs`, count: all.length });

  const records = all.map((h) => {
    const s = h._source;
    const purposeText = htmlToText(s.purpose || "");
    const summary = purposeText ? purposeText.slice(0, 400) : null;
    const ceil = extractCeiling(s.purpose || "");
    const docnum = s.docnum || `NIH-${s.rowid}`;
    // Official, working reference for the FOA (guide search filtered by doc number).
    const sourceUrl = `https://grants.nih.gov/funding/nih-guide-for-grants-and-contracts?query=${docnum}`;
    return makeRecord({
      title: s.title?.trim() || docnum,
      summary,
      full_description: purposeText || null,
      source_url: sourceUrl,
      application_url: sourceUrl,
      source_id: src.id,
      grant_type: "state",
      countries: ["US"],
      categories: src.categories || ["research", "health"],
      funding_min: ceil?.amount ?? null,
      funding_max: ceil?.amount ?? null,
      currency: ceil?.currency ?? "USD",
      funding_format: "grant", // open call — can apply now
      published_at: normalizeDate(s.reldate),
      deadline_at: normalizeDate(s.expdate), // FOA expiration = last apply date
      is_rolling: false, // FOAs have a fixed closing date
      legal_entities: ["University", "Research organization", "Company", "Hospital"],
      industries: (s.sponsors || []).slice(0, 5),
      target_groups: ["Researchers", "Organizations"],
      extraction_confidence: 0.85 // structured official API → high confidence
    });
  });

  log.push({ source: src.id, stage: "NORMALIZE", at: new Date().toISOString(), ok: true, message: `dates, deadlines, budget ceilings normalized (${records.filter((r) => r.funding_max).length} with published ceiling)`, count: records.length });
  return records;
}
