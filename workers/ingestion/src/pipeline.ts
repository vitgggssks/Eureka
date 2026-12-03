import { CrawlLog, GrantRecord, SourceDefinition } from "./types";
import { findDuplicates } from "./dedupe";
import { crawlNihReporter } from "./adapters/nihReporter";
import { crawlNihGuide } from "./adapters/nihGuide";
import { crawlArcAustralia } from "./adapters/arcAustralia";
import { crawlGrantsGov } from "./adapters/grantsGov";
import { crawlUsaspending } from "./adapters/usaspending";
import { crawlGetGrant } from "./adapters/getgrant";
import { crawlCordis } from "./adapters/cordis";
import { crawlEuSedia } from "./adapters/euSedia";
import { crawlGlobalSource } from "./adapters/globalScraper";
import type { GlobalSource } from "./adapters/globalRegistry";
import { crawlRss } from "./adapters/rss";
import { crawlUkGtr } from "./adapters/ukGtR";
import { crawlOpenAire } from "./adapters/openAire";

/* ============================================================
   GRANTWORLD INGESTION PIPELINE
   DISCOVERY → FETCH → EXTRACT → NORMALIZE → DEDUPLICATE →
   VERIFY → INDEX → PUBLISH
   - VERIFY: records land as draft/pending on the platform and
     require admin verification against the official source.
   - PUBLISH: push to POST /api/v1/ingest with INGESTION_TOKEN.
   ============================================================ */

export interface PipelineResult {
  source: string;
  ok: boolean;
  logs: CrawlLog[];
  records: GrantRecord[];
  duplicates: number[];
  published: { created: number; updated: number } | null;
  error?: string;
}

export interface PublishTarget {
  endpoint: string;   // e.g. https://grantworld.vercel.app/api/v1/ingest
  token: string;      // INGESTION_TOKEN
}

export async function runSource(src: SourceDefinition, target?: PublishTarget): Promise<PipelineResult> {
  const logs: CrawlLog[] = [];
  const result: PipelineResult = { source: src.id, ok: false, logs, records: [], duplicates: [], published: null };

  try {
    if (src.requiresVerification) {
      throw new Error(`Source "${src.id}" is marked requiresVerification — an admin must verify the endpoint URL before crawling (docs/INGESTION.md).`);
    }

    /* FETCH + EXTRACT + NORMALIZE */
    let records: GrantRecord[];
    switch (src.adapter) {
      case "nihReporter": records = await crawlNihReporter(src, logs); break;
      case "nihGuide": records = await crawlNihGuide(src, logs); break;
      case "arcAustralia": records = await crawlArcAustralia(src, logs); break;
      case "grantsGov": records = await crawlGrantsGov(src, logs); break;
      case "usaspending": records = await crawlUsaspending(src, logs); break;
      case "getgrant": records = await crawlGetGrant(src, logs); break;
      case "cordis": records = await crawlCordis({ limit: src.limit || 200, onProgress: (m) => logs.push({ source: src.id, stage: "FETCH", at: new Date().toISOString(), ok: true, message: m }) }); break;
      case "eu-sedia": records = await crawlEuSedia({ limit: src.limit || 200, onProgress: (m) => logs.push({ source: src.id, stage: "FETCH", at: new Date().toISOString(), ok: true, message: m }) }); break;
      case "global": {
        const gs: GlobalSource = {
          id: src.id, name: src.name, url: src.url, adapter: "html",
          country: src.country || "XX", region: "EU", type: "government",
        };
        records = await crawlGlobalSource(gs, (m) => logs.push({ source: src.id, stage: "FETCH", at: new Date().toISOString(), ok: true, message: m }), src.limit || 30);
        break;
      }
      case "rss": records = await crawlRss(src, logs); break;
      case "ukGtr": records = await crawlUkGtr(src, logs); break;
      case "openAire": records = await crawlOpenAire(src, logs); break;
      default: throw new Error(`Unknown adapter: ${src.adapter}`);
    }
    result.records = records;

    /* DEDUPLICATE */
    result.duplicates = findDuplicates(records.map((r) => ({ key: r.source_url, title: r.title })));
    logs.push({ source: src.id, stage: "DEDUPLICATE", at: new Date().toISOString(), ok: true, message: `${result.duplicates.length} duplicates flagged for review`, count: result.duplicates.length });

    if (target && records.length > 0) {
      logs.push({ source: src.id, stage: "PUBLISH", at: new Date().toISOString(), ok: true, message: `POST ${target.endpoint}` });
      const res = await fetch(target.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${target.token}` },
        body: JSON.stringify({ source_id: src.id, items: records })
      });
      const txt = await res.text();
      if (!res.ok) throw new Error(`Ingest endpoint ${res.status}: ${txt.slice(0, 200)}`);
      result.published = JSON.parse(txt) as { created: number; updated: number };
      logs.push({ source: src.id, stage: "PUBLISH", at: new Date().toISOString(), ok: true, message: `created=${result.published.created} updated=${result.published.updated}` });
    } else {
      logs.push({ source: src.id, stage: "INDEX", at: new Date().toISOString(), ok: true, message: target ? "no records to publish" : "dry-run — records not published" });
    }

    result.ok = true;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    result.error = message;
    logs.push({ source: src.id, stage: "FETCH", at: new Date().toISOString(), ok: false, message });
  }
  return result;
}
