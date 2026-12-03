import { writeFileSync } from "fs";
import { SourceDefinition, GrantRecord } from "./types";
import { runSource, PublishTarget } from "./pipeline";
import { GLOBAL_SOURCES, sourcesByRegion } from "./adapters/globalRegistry";
import { crawlGlobalRegion } from "./adapters/globalScraper";

/* ============================================================
   BATCH COLLECTOR — fills the database with diverse grants.
   Rotates topic keywords per source, dedupes globally by URL,
   then either publishes to the platform or dumps normalized
   records to JSON (for baseline seeding).

   Usage:
     npx tsx src/batch.ts --endpoint URL --token TOK          # publish
     npx tsx src/batch.ts --dump /tmp/batch.json [--cap N]    # collect only
   ============================================================ */

const TOPICS = [
  "renewable energy", "public health", "climate change", "artificial intelligence",
  "education", "sustainable agriculture", "water management", "vaccines"
];

function baseSources(): Array<SourceDefinition & { topicPlan: Array<Partial<SourceDefinition>> }> {
  return [
    {
      id: "nih-reporter",
      name: "NIH RePORTER (US research awards)",
      adapter: "nihReporter",
      url: "https://api.reporter.nih.gov/v2/projects/search",
      country: "US", language: "en", grantType: "state",
      categories: ["research", "health"],
      enabled: true, requiresVerification: false,
      limit: 200,
      topicPlan: [
        { offset: 0 }, { offset: 200 }, { offset: 400 }, { offset: 600 },
        { offset: 800 }, { offset: 1000 }, { offset: 1200 }, { offset: 1400 },
        { offset: 1600 }, { offset: 1800 }, { offset: 2000 }, { offset: 2200 },
        { offset: 2400 }, { offset: 2600 }, { offset: 2800 }, { offset: 3000 }
      ]
    },
    {
      id: "nih-guide",
      name: "NIH Guide for Grants and Contracts (open FOAs)",
      adapter: "nihGuide",
      url: "https://vtbgfslh0k.execute-api.us-east-1.amazonaws.com/prod/data",
      country: "US", language: "en", grantType: "state",
      categories: ["research", "health"],
      enabled: true, requiresVerification: false,
      limit: 100,
      topicPlan: [{}] // one pass fetches all active FOAs (no keyword/pagination needed)
    },
    {
      id: "arc-australia",
      name: "Australian Research Council (ARC grants, AU/Oceania)",
      adapter: "arcAustralia",
      url: "https://dataportal.arc.gov.au/NCGP/API/grants",
      country: "AU", language: "en", grantType: "state",
      categories: ["research"],
      enabled: true, requiresVerification: false,
      limit: 100,
      topicPlan: [{}] // one pass fetches Active grants
    },
    {
      id: "uk-gtr",
      name: "UK Gateway to Research (UKRI grants)",
      adapter: "ukGtr",
      url: "https://gtr.ukri.org/gtr/api/projects",
      country: "GB", language: "en", grantType: "state",
      categories: ["research"],
      enabled: true, requiresVerification: false,
      limit: 10,
      topicPlan: TOPICS.map((keyword, i) => ({ keyword, page: (i % 2) + 1 }))
    },
    {
      id: "openaire",
      name: "OpenAIRE (EU & national funded projects)",
      adapter: "openAire",
      url: "https://api.openaire.eu/search/projects",
      country: "EU", language: "en", grantType: "international",
      categories: ["research", "international"],
      enabled: true, requiresVerification: false,
      limit: 10,
      topicPlan: TOPICS.map((keyword, i) => ({ keyword, page: (i % 3) + 1 }))
    },
    {
      id: "grants-gov",
      name: "Grants.gov (US federal funding opportunities, keyless)",
      adapter: "grantsGov",
      url: "https://api.grants.gov/v1/api/search2",
      country: "US", language: "en", grantType: "state",
      categories: ["state-public"],
      enabled: true, requiresVerification: false,
      limit: 50,
      topicPlan: [
        { offset: 0 }, { offset: 50 }, { offset: 100 }, { offset: 150 },
        { offset: 200 }, { offset: 250 }, { offset: 300 }, { offset: 350 },
        { offset: 400 }, { offset: 450 }
      ]
    },
    {
      id: "usaspending",
      name: "USAspending.gov (US federal grant awards register, keyless)",
      adapter: "usaspending",
      url: "https://api.usaspending.gov/api/v2/search/spending_by_award/",
      country: "US", language: "en", grantType: "state",
      categories: ["state-public"],
      enabled: true, requiresVerification: false,
      limit: 50,
      topicPlan: [
        { offset: 1 }, { offset: 2 }, { offset: 3 }, { offset: 4 }, { offset: 5 }
      ]
    },
    {
      id: "getgrant",
      name: "GetGrant.ua (Ukraine grant catalogue, active open calls)",
      adapter: "getgrant",
      url: "https://getgrant.ua/sitemap.xml",
      country: "UA", language: "en", grantType: "state",
      categories: ["state-public", "international"],
      enabled: true, requiresVerification: false,
      limit: 100,
      topicPlan: [{}] // one pass: sitemap + all category pages + detail pages
    },
    {
      id: "cordis",
      name: "CORDIS (EU Horizon Europe project database, keyless API)",
      adapter: "cordis",
      url: "https://cordis.europa.eu/api/search/results",
      country: "EU", language: "en", grantType: "international",
      categories: ["eu", "research"],
      enabled: true, requiresVerification: false,
      limit: 200,
      topicPlan: [{}] // one pass: top 200 Horizon Europe projects
    },
    {
      id: "eu-sedia",
      name: "EU SEDIA (Funding & Tenders Portal open calls, keyless API)",
      adapter: "eu-sedia",
      url: "https://api.tech.ec.europa.eu/search-api/prod/rest/search?apiKey=SEDIA",
      country: "EU", language: "en", grantType: "international",
      categories: ["eu"],
      enabled: true, requiresVerification: false,
      limit: 100,
      topicPlan: [{}] // one pass: open calls from EU portal
    }
  ];
}

async function main() {
  const args = process.argv.slice(2);
  const arg = (n: string) => {
    const i = args.indexOf(n);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const endpoint = arg("--endpoint");
  const token = arg("--token");
  const dumpPath = arg("--dump");
  const cap = Number(arg("--cap") || 300);

  const target: PublishTarget | undefined = endpoint && token ? { endpoint, token } : undefined;
  console.log(`GRANTWORLD batch collector — ${target ? `publishing to ${endpoint}` : dumpPath ? `dumping to ${dumpPath}` : "dry run"}\n`);

  const seen = new Set<string>();
  const all: GrantRecord[] = [];
  const perSource: Record<string, number> = {};

  for (const src of baseSources()) {
    let srcCount = 0;
    for (const patch of src.topicPlan) {
      if (all.length >= cap) break;
      const run: SourceDefinition = { ...src, ...patch, limit: Math.min(src.limit || 10, cap - all.length) };
      const res = await runSource(run, undefined); // collect first, dedupe globally
      if (!res.ok) {
        console.error(`  ✗ ${run.id} [${JSON.stringify(patch)}]: ${res.error}`);
        continue;
      }
      let fresh = 0;
      for (const r of res.records) {
        if (seen.has(r.source_url) || all.length >= cap) continue;
        seen.add(r.source_url);
        all.push(r);
        fresh++;
      }
      srcCount += fresh;
      process.stdout.write(`  ${src.id} ${JSON.stringify(patch)} → +${fresh}\n`);
    }
    perSource[src.id] = srcCount;
  }

  // ============================================================
  // GLOBAL PARALLEL CRAWL — official sources across 200+ countries
  // Crawls government portals, national foundations, EU programs
  // in parallel by region (not commercial aggregators).
  // ============================================================
  if (all.length < cap) {
    console.log(`\n--- Global parallel crawl (${GLOBAL_SOURCES.length} sources, ${Object.keys(sourcesByRegion()).length} regions) ---`);
    const regionGroups = sourcesByRegion();
    const globalResults: GrantRecord[] = [];

    const regionPromises = Object.entries(regionGroups).map(async ([region, sources]) => {
      console.log(`  Region ${region}: ${sources.length} sources`);
      const found = await crawlGlobalRegion(
        sources,
        (msg) => console.log(msg),
        Math.min(30, cap - all.length - globalResults.length),
        5 // concurrency per region
      );
      return found;
    });

    const allRegionResults = await Promise.all(regionPromises);
    for (const regionResults of allRegionResults) {
      for (const r of regionResults) {
        if (seen.has(r.source_url) || all.length >= cap) continue;
        seen.add(r.source_url);
        all.push(r);
        globalResults.push(r);
      }
    }

    // Per-source counts for global sources
    for (const src of GLOBAL_SOURCES) {
      const cnt = globalResults.filter((r) => r.source_id === src.id).length;
      if (cnt > 0) perSource[src.id] = cnt;
    }
    console.log(`Global crawl: ${globalResults.length} grants from ${GLOBAL_SOURCES.length} sources`);
  }

  console.log(`\nTotal unique records: ${all.length}`);
  console.log("Per source:", perSource);

  if (dumpPath) {
    writeFileSync(dumpPath, JSON.stringify({ generated_at: new Date().toISOString(), records: all }, null, 1));
    console.log(`Dumped → ${dumpPath}`);
  }
  if (target && all.length > 0) {
    // publish grouped by source (source stats stay accurate per source)
    const bySource = new Map<string, GrantRecord[]>();
    for (const r of all) bySource.set(r.source_id, [...(bySource.get(r.source_id) || []), r]);
    for (const [sourceId, items] of bySource) {
      for (let i = 0; i < items.length; i += 40) {
        const chunk = items.slice(i, i + 40);
        const res = await fetch(target.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${target.token}` },
          body: JSON.stringify({ source_id: sourceId, items: chunk })
        });
        const txt = await res.text();
        console.log(`Publish ${sourceId} ${i}-${i + chunk.length}: ${res.status} ${txt.slice(0, 60)}`);
      }
    }
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
