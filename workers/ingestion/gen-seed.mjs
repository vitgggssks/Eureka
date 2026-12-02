/* Generates apps/web/lib/seed/ingested.ts from the batch collector dump.
   Maps GrantRecord -> GrantProgram exactly like store.ingestGrants(),
   but with status "published" / verification_status "verified" (real,
   already-crawled records) and deterministic ids (stable across re-runs). */
import { readFileSync, writeFileSync } from "fs";
import { createHash } from "crypto";

const dump = JSON.parse(readFileSync("/tmp/batch_full.json", "utf8"));
const records = dump.records;

const sha256 = (s) => createHash("sha256").update(s).digest("hex");
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);
const nowIso = () => new Date().toISOString();
const todayIso = () => new Date().toISOString().slice(0, 10);

const out = records.map((it) => {
  const src = it.source_url || "";
  const gid = it.source_id || "";
  const id = "gp_" + sha256(src + "|" + gid).slice(0, 12);
  const slug = slugify(it.title || "program") + "-" + sha256(src).slice(0, 8);
  const today = todayIso();
  return {
    id,
    title: it.title,
    slug,
    summary: it.summary || "",
    full_description: it.full_description || it.summary || "",
    grant_type: it.grant_type || "state",
    source_url: src,
    application_url: it.application_url || src,
    source_id: gid,
    countries: it.countries || [],
    regions_states: [],
    municipalities: [],
    eligible_applicant_locations: it.countries || [],
    funding_min: it.funding_min ?? null,
    funding_max: it.funding_max ?? null,
    currency: it.currency || null,
    funding_format: it.funding_format || "grant",
    co_financing_required: null,
    legal_entities: it.legal_entities || [],
    industries: it.industries || [],
    nace_codes: [],
    kved_codes: [],
    company_age_months: null,
    team_size: null,
    target_groups: it.target_groups || [],
    de_minimis: null,
    published_at: it.published_at || today,
    opens_at: null,
    deadline_at: it.deadline_at || null,
    timezone: null,
    is_rolling: it.is_rolling || (it.deadline_at ? false : true),
    status: "published",
    verification_status: "verified",
    verified_at: nowIso(),
    extraction_confidence: it.extraction_confidence ?? null,
    categories: it.categories || [],
    created_at: nowIso(),
    updated_at: nowIso(),
    is_demo: false
  };
});

// Strip the heavy full_description from the JSON baseline — the homepage
// sum and grant list/API only need summary. Keeping the JSON under the
// 10MB Vercel inline-file deploy limit.
const jsonOut = out.map((r) => {
  const { full_description, ...rest } = r;
  return rest;
});

// Write a compact JSON baseline for runtime loading (avoids bundling a huge TS array).
writeFileSync("/home/user/grantworld-platform/apps/web/lib/seed/ingested.json", JSON.stringify(jsonOut));
console.log(`Wrote ${jsonOut.length} records → apps/web/lib/seed/ingested.json`);
console.log("By source:", JSON.stringify(out.reduce((a, r) => ((a[r.source_id] = (a[r.source_id] || 0) + 1), a), {})));
console.log("By format:", JSON.stringify(out.reduce((a, r) => ((a[r.funding_format] = (a[r.funding_format] || 0) + 1), a), {})));
