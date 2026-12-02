# GRANTWORLD — Delivery Roadmap (12 phases)

| Phase | Scope | Status |
|---|---|---|
| 1 — Project setup & architecture | Monorepo, design tokens, docs | ✅ done |
| 2 — Database & authentication | Prisma schema (30 tables) + seeds, session/JWT auth, RBAC | ✅ core done · OAuth2/OIDC+MFA hardening 🔜 |
| 3 — Main website & grant catalog | 40+ pages, catalog, details, countries, categories | ✅ done |
| 4 — Search & filters | NL parser (deterministic), filters, sorting, pagination, matching engine v1 | ✅ done |
| 5 — Automated data ingestion | Pipeline + adapters, verification queue, duplicate detection, updates history | ✅ v1 done (NIH live) · scheduler + more sources 🔜 |
| 6 — AI matching (pgvector) | Embeddings store, semantic layer on top of rule engine | 🔜 (interface prepared) |
| 7 — User dashboard depth | Document storage (S3), email reminders (BullMQ), team seats | 🟡 partial (UI done, storage/emails need infra) |
| 8 — Subscriptions & payments | 7 plans, trials, promo, abstraction layer | 🟡 logic done · Stripe wiring needs key |
| 9 — Admin panel | 14 sections shipped | ✅ done |
| 10 — AI Grant Writer | 13-section deterministic drafts, budget generator | ✅ v1 done · LLM enrichment 🔜 (router adapter point ready) |
| 11 — B2B API & white label | API keys, usage, docs; tenant tables + admin UI | 🟡 v1 done · webhook events + tenant routing 🔜 |
| 12 — Testing & deployment | Unit tests (13 ✅), E2E suite, k8s manifests, pen-test | 🔜 |

## Verification checklist per phase (enforced)

- [x] Code review pass — TypeScript strict, no `any` leaks in domain logic
- [x] Tests — `workers/ingestion` vitest (13 passing); api jest spec scaffolding
- [x] Responsive — desktop-first (1440–1920) + tablet/mobile breakpoints
- [x] Security — RBAC on all cabinets/API, HttpOnly cookies, audit log, no secrets in repo
- [x] Docs — README/API/ARCHITECTURE/DEPLOYMENT/INGESTION
