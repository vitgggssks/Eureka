import { SourceDefinition } from "./types";
import { runSource, PublishTarget } from "./pipeline";

/* CLI: npm run crawl -- --source nih-reporter [--endpoint URL --token T | --dry] [--limit N] */

const args = process.argv.slice(2);
function arg(name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}
const dry = args.includes("--dry") || !arg("--endpoint");

const SOURCES: SourceDefinition[] = [
  {
    id: "nih-reporter",
    name: "NIH RePORTER (US research awards)",
    adapter: "nihReporter",
    url: "https://api.reporter.nih.gov/v2/projects/search",
    country: "US",
    language: "en",
    grantType: "state",
    categories: ["research", "health"],
    enabled: true,
    requiresVerification: false,
    limit: Number(arg("--limit") || 20)
  },
  {
    id: "grants-gov",
    name: "Grants.gov (US federal opportunities)",
    adapter: "grantsGov",
    url: "https://api.grants.gov/v1/api/search",
    country: "US",
    language: "en",
    grantType: "state",
    categories: ["state-public"],
    apiKeyEnv: "GRANTS_GOV_API_KEY",
    enabled: true,
    requiresVerification: false,
    limit: Number(arg("--limit") || 20)
  },
  {
    id: "uk-gtr",
    name: "UK Gateway to Research (UKRI grants)",
    adapter: "ukGtr",
    url: "https://gtr.ukri.org/gtr/api/projects",
    country: "GB",
    language: "en",
    grantType: "state",
    categories: ["research"],
    enabled: true,
    requiresVerification: false,
    limit: Number(arg("--limit") || 15)
  },
  {
    id: "openaire",
    name: "OpenAIRE (EU & national funded projects)",
    adapter: "openAire",
    url: "https://api.openaire.eu/search/projects",
    country: "EU",
    language: "en",
    grantType: "international",
    categories: ["research", "international"],
    enabled: true,
    requiresVerification: false,
    limit: Number(arg("--limit") || 15)
  }
];

async function main() {
  const sourceId = arg("--source");
  const srcs = SOURCES.filter((s) => !sourceId || s.id === sourceId);
  if (srcs.length === 0) {
    console.error(`Unknown source "${sourceId}". Available: ${SOURCES.map((s) => s.id).join(", ")}`);
    process.exit(1);
  }
  const target: PublishTarget | undefined = dry
    ? undefined
    : { endpoint: arg("--endpoint")!, token: arg("--token")! };

  console.log(`GRANTWORLD ingestion — ${dry ? "DRY RUN (no publishing)" : `publishing to ${target!.endpoint}`}\n`);

  for (const src of srcs) {
    console.log(`▶ Source: ${src.name} (${src.id})`);
    const res = await runSource(src, target);
    for (const l of res.logs) {
      console.log(`  [${l.stage}] ${l.ok ? "✓" : "✗"} ${l.message}`);
    }
    if (res.ok) {
      console.log(`  records: ${res.records.length}, duplicates flagged: ${res.duplicates.length}`);
      for (const r of res.records.slice(0, 3)) {
        console.log(`   · ${r.title.slice(0, 80)}`);
        console.log(`     funding: ${r.funding_min ?? "—"} ${r.currency ?? ""} | start: ${r.published_at ?? "—"} | confidence: ${r.extraction_confidence}`);
        console.log(`     source: ${r.source_url}`);
      }
    } else {
      console.error(`  FAILED: ${res.error}`);
    }
    console.log("");
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
