# GRANTWORLD — Automated Grant Ingestion Engine

Pipeline: `DISCOVERY → FETCH → EXTRACT → NORMALIZE → DEDUPLICATE → VERIFY → INDEX → PUBLISH`

## Status of sources (as shipped)

| Source | Adapter | Key | Status |
|---|---|---|---|
| **NIH RePORTER** (US research awards) | `adapters/nihReporter.ts` | none | ✅ **live** — real crawls executed & verified end-to-end |
| **UK Gateway to Research** (UKRI grants) | `adapters/ukGtR.ts` | none | ✅ **live** — keyless, verified against API (2026-12) |
| **OpenAIRE** (EU + national funded projects, multi-country) | `adapters/openAire.ts` | none | ✅ **live** — keyless, verified; per-project URLs + EUR costs |
| **Grants.gov** (US federal opportunities) | `adapters/grantsGov.ts` | `GRANTS_GOV_API_KEY` (401 without it — verified) | ✅ adapter ready, needs free key |
| EU Funding & Tenders Portal | — | — | 📋 registered, `requiresVerification` — endpoint must be admin-verified before enabling |
| Any RSS/Atom donor feed | `adapters/rss.ts` | — | ✅ generic adapter |
| Canada Open Government (CKAN) | — | — | 🔍 probed: API works but returns datasets, not grant calls — excluded for honesty reasons |
| HTML portal (selectors) | `adapters/html.ts` template | — | 📋 template; per-source selectors, admin-verified |

Verified multi-source run: `NIH 8 + GtR 20 + OpenAIRE 8 = 36 real records` ingested → admin-verified → published; re-crawl updates in place (`created=0, updated=36`), no duplicates.

## Running

```bash
cd workers/ingestion && npm install

# Dry run (no publishing) — prints normalized records:
npx tsx src/cli.ts --source nih-reporter --limit 10

# Real run against the platform:
npx tsx src/cli.ts --source nih-reporter \
  --endpoint https://grantworld.vercel.app/api/v1/ingest \
  --token $INGESTION_TOKEN --limit 50
```

## What each stage guarantees

- **FETCH** — official APIs and permitted public pages only; UA identifies the bot; robots.txt/rate limits respected; no technical-restriction circumvention.
- **EXTRACT** — structured field mapping per adapter. The optional AI extractor (`OPENAI_API_BASE` compatible router) only fills fields it can ground in the source text; otherwise `null`.
- **NORMALIZE** — currency symbols/words → ISO, amounts (k/million/billion), RFC+ISO dates, country adjectives → ISO-2 (`tests/normalize.test.ts`, 13 tests).
- **DEDUPLICATE** — exact URL match + title token Jaccard ≥ 0.8 (`tests` included). Suspects are flagged for review — never silently merged.
- **VERIFY** — records land `draft/pending` on the platform; **publishing requires admin verification** against the official source (Verification Queue). Extraction confidence is stored per record.
- **INDEX/PUBLISH** — `POST /api/v1/ingest` with `Bearer $INGESTION_TOKEN`; re-crawls update fields and append `GrantVersion` history; stale programs are closed, not deleted.

## Adding a new source

1. Add an entry to `src/cli.ts SOURCES` (or `sources.json` config) with `requiresVerification: true`.
2. Write an adapter (API → map fields; HTML → selector config).
3. Dry-run, inspect normalized output.
4. Admin verifies the source in **Admin → Sources & Crawlers**, enables it.
5. Schedule per `frequencyHours` (cron or BullMQ repeatable job).

Rule: **a source that a human hasn't verified never runs.**
