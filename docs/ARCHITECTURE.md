# GRANTWORLD — Architecture

## High-level

```
                        ┌──────────────────────────────────────────────┐
                        │                BROWSERS / API CLIENTS        │
                        └──────────────┬───────────────────────┬───────┘
                                       │                       │
                        ┌──────────────▼──────────┐   ┌────────▼────────┐
                        │  Next.js 14 (apps/web)  │   │  B2B API keys   │
                        │  - Public catalog       │   └────────┬────────┘
                        │  - Dashboards (U/B2B/A) │            │
                        │  - REST API v1 handlers │            │
                        └──────────────┬──────────┘            │
                     API_BASE_URL ─────┤ (demo: in-process store)
                                       │                       │
                        ┌──────────────▼───────────────────────▼───────┐
                        │        NestJS API (apps/api, :4000)          │
                        │  auth(JWT) · grants · matching · billing     │
                        │  admin · ingest · sources · reference        │
                        └───┬─────────┬─────────┬──────────┬────────────┘
                            │         │         │          │
                 ┌──────────▼──┐ ┌────▼───┐ ┌───▼───┐ ┌────▼─────┐
                 │ PostgreSQL  │ │ Redis  │ │ Open  │ │ S3 storage│
                 │ +PostGIS    │ │ (BullMQ)│ │Search │ │ (MinIO)  │
                 │ +pgvector   │ └────────┘ └───────┘ └──────────┘
                 └──────────▲──┘
                            │ upsert draft records (Bearer INGESTION_TOKEN)
                 ┌──────────┴──────────────────────────────┐
                 │  Ingestion workers (workers/ingestion)  │
                 │  DISCOVERY→FETCH→EXTRACT→NORMALIZE→     │
                 │  DEDUPLICATE→VERIFY→INDEX→PUBLISH       │
                 │  adapters: api · rss · html · pdf       │
                 └─────────────────────────────────────────┘
```

## Design decisions

1. **Two deployables, one contract.** The Next.js app ships route handlers implementing the same `/api/v1` contract as NestJS. In demo mode it uses an in-process store (same interface as the Prisma repository). Point `API_BASE_URL` at NestJS for full persistence. This lets the product go live on Vercel today while the Postgres stack runs anywhere via docker-compose.

2. **GrantProgram as the universal entity.** Five grant types (state, international, municipal, communal, private) share one schema; taxonomy (countries/categories) is data, not code — new countries, sources and categories need no structural changes.

3. **Eligibility ≠ similarity.** AI Matching keeps the deterministic legal-eligibility rule engine (explainable score with met/unmet criteria) strictly separate from the semantic layer (pgvector + LLM, Phase 6). No black-box eligibility.

4. **Verification gate.** Nothing publishes without human verification against the official source — crawled or partner-submitted alike. Full change history in `GrantVersion`.

5. **Honest AI.** LLM router is optional infrastructure. Extractor/writer agents degrade to deterministic rules/templates without keys; unknown fields are `null`, drafts use `[PLACEHOLDER]`.

6. **Payments abstraction.** `BillingService` defines the checkout contract; Stripe adapter plugs in via env. Without keys the system records `trialing/pending` and says so — never fakes a charge.

7. **Tenancy-ready.** `Tenant`/`TenantMember` tables + per-row `tenant_id` scoping pattern for white label (grants.bank.com style portals), data isolation enforced at the query layer.

## Security (implemented / roadmap)

| Control | Status |
|---|---|
| HttpOnly + SameSite cookies, HMAC-signed sessions | ✅ web |
| JWT (7d) + bcrypt hashes | ✅ apps/api |
| RBAC (user/partner/admin) on pages + API | ✅ both |
| Audit log of admin actions | ✅ both |
| OAuth2/OIDC SSO | 🔜 Phase 2 hardening (adapter point in auth module) |
| MFA (TOTP) | 🔜 Phase 2 (`mfaEnabled` field shipped) |
| Rate limiting | ✅ basic (per-key) / Redis-backed 🔜 |
| Encryption at rest, KMS, pen-test | 🔜 Phase 12 |

## Scaling path

- Stateless web/API → horizontal scale behind LB/CDN (Vercel edge for web already).
- Heavy crawl/AI work is out-of-process (BullMQ workers + Temporal for long workflows) → scale independently.
- Postgres: read replicas; partition `GrantProgram` by region if >10M rows; pgvector HNSW index for embeddings.
- OpenSearch profile for faceted full-text at scale (`docker compose --profile search up`).
- Crawl scheduling: BullMQ repeatable jobs per source `frequencyHours` + dead-letter queue for failures.
