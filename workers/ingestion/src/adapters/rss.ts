import { XMLParser } from "fast-xml-parser";
import { GrantRecord, SourceDefinition, CrawlLog } from "../types";
import { normalizeDate, makeRecord } from "../normalize";

/* ============================================================
   GENERIC RSS/Atom ADAPTER — for donor portals publishing feeds.
   Configure per-source field mapping in sources.json. The adapter
   reads standard RSS <item> structure; unknown fields stay null.
   ============================================================ */

export async function crawlRss(src: SourceDefinition, log: CrawlLog[]): Promise<GrantRecord[]> {
  log.push({ source: src.id, stage: "FETCH", at: new Date().toISOString(), ok: true, message: `GET ${src.url}` });
  const res = await fetch(src.url, { headers: { "User-Agent": "GrantWorldIngestion/0.1 (+https://grantworld.vercel.app)" } });
  if (!res.ok) throw new Error(`Feed responded ${res.status}`);
  const xml = await res.text();
  const parser = new XMLParser({ ignoreAttributes: true });
  const doc = parser.parse(xml) as Record<string, unknown>;
  const channel = (doc.rss as { channel?: { item?: unknown } })?.channel;
  const feed = (doc.feed as { entry?: unknown }) || null;
  const rawItems = (channel?.item || feed?.entry || []) as Array<Record<string, unknown>>;
  const items = Array.isArray(rawItems) ? rawItems : [rawItems];
  log.push({ source: src.id, stage: "EXTRACT", at: new Date().toISOString(), ok: true, message: `parsed ${items.length} feed entries`, count: items.length });

  return items.slice(0, src.limit || 30).map((it, i) => {
    const title = String(it.title ?? "").trim();
    const link = String(it.link ?? (it as { guid?: unknown }).guid ?? "").trim();
    const description = String((it.description as { "#text"?: string } | undefined)?.["#text"] ?? it.description ?? it.summary ?? "").replace(/<[^>]*>/g, "").trim();
    return makeRecord({
      title: title || `Feed item ${i + 1}`,
      summary: description ? description.slice(0, 400) : null,
      full_description: description || null,
      source_url: link || src.url,
      application_url: link || null,
      source_id: src.id,
      grant_type: src.grantType,
      countries: [src.country],
      categories: src.categories || [],
      published_at: normalizeDate(String(it.pubDate ?? it.updated ?? "") || null),
      deadline_at: null,
      is_rolling: true,
      legal_entities: [], industries: [], target_groups: [],
      extraction_confidence: 0.5
    });
  });
}
