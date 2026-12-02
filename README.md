# 🌍 GRANTWORLD — Global Grant Aggregator SaaS

**One Platform. All Funding Opportunities.**

GRANTWORLD aggregates grant programs from every continent — state, international, municipal, communal and private funding — into one searchable, explainable SaaS platform with AI matching, an application pipeline, B2B publishing, a public REST API and white-label portals.

> **Live deployment:** https://grantworld.vercel.app
> **Repository:** https://github.com/vitgggssks/GRANTWORLD

---

## What is actually implemented (Phase 1–4 shipped)

| Area | Status |
|---|---|
| **Frontend** — 40+ pages: public catalog, search, grant details, countries, categories, pricing, auth | ✅ Next.js 14 + TypeScript + Tailwind (design tokens) |
| **User dashboard** — overview, hybrid AI matching (rules 60% + TF-IDF semantic 40%, pgvector-ready), saved grants, applications Kanban + tracker, calendar, AI Grant Writer, budget generator, billing, notifications | ✅ functional |
| **B2B partner cabinet** — publish programs, analytics (views/CTR), API keys, billing | ✅ functional |
| **Admin control center** — 14 sections: grant DB, verification queue, duplicate detection, sources & crawlers, AI agents, taxonomy, billing, API, white label, monitoring, audit | ✅ functional |
| **Auth** — sessions (HttpOnly cookies, HMAC), roles (user/partner/admin), demo accounts | ✅ demo-grade; OAuth2/OIDC in `apps/api` |
| **REST API v1** — grants, search (NL), countries, categories, matching, analytics, sources, api-keys, ingest, admin actions | ✅ documented in `docs/API.md` |
| **Ingestion engine** — pipeline with **4 real adapters, 3 live keyless** | ✅ NIH RePORTER + UK GtR + OpenAIRE verified live (36-record multi-source run); Grants.gov ready (needs free key); generic RSS included |
| **Database** — PostgreSQL schema (30 tables, Prisma) **+ working persistence layer in the web app** (JSONB document mode, auto-bootstrap, cold-start-safe) | ✅ `DATABASE_URL` switch: Neon/Supabase or embedded PGlite — persistence verified across restarts |
| **NestJS backend** — auth (JWT), grants, reference, sources, matching, billing abstraction, admin, ingest | ✅ code complete, deploy via docker-compose |
| **Tests** — normalization, dedupe (13 unit tests) | ✅ `npm test -w workers/ingestion` |
| **Subscriptions** — 7 plans (Free…Enterprise, Donor), monthly/annual, trials, promo codes, payment-abstraction layer | ✅ UI + API; real charging requires a Stripe key |

### Data honesty principles (enforced in code)

- **Demo dataset is clearly marked**: every sample grant carries `is_demo: true` and a visible "Demo" badge across the UI.
- **Real records only from verified sources**: ingestion lands records as `draft/pending`; they publish **only after admin verification** against the official source.
- **Unknown stays unknown**: if a source doesn't publish an amount or deadline, the field stays `null`/`—` — the system never invents data.
- **The AI Grant Writer never fabricates facts**: missing information becomes an explicit `[PLACEHOLDER]`.
- **No fake automation claims**: "Run now" on a source works only when the worker is connected; the platform tells you honestly when a payment provider is not configured.

---

## Quick start

### Option A — full stack with Docker (PostgreSQL + NestJS API)

```bash
git clone https://github.com/vitgggssks/GRANTWORLD.git
cd GRANTWORLD
JWT_SECRET=$(openssl rand -hex 32) INGESTION_TOKEN=$(openssl rand -hex 24) docker compose up -d --build
# → Web: http://localhost:3000  API: http://localhost:4000/api/v1
```

Run a real crawl against the API:

```bash
docker compose --profile crawler up crawler
# or locally:
cd workers/ingestion && npm i && npx tsx src/cli.ts --source nih-reporter \
  --endpoint http://localhost:4000/api/v1/ingest --token $INGESTION_TOKEN --limit 20
```

### Option B — frontend only (what runs on Vercel now)

```bash
cd apps/web
npm install
npm run dev   # http://localhost:3000 — in-process demo store, no DB needed
```

**Try without registration:** open `/dashboard` — a free anonymous demo session is provisioned automatically (full basic toolkit, no forms). **Demo accounts** for role testing: `admin@grantworld.io / admin123` · `demo@grantworld.io / demo1234` · `donor@grantworld.io / donor1234`

### Environment variables

See `.env.example` at repo root and `apps/api/.env.example`.

---

## Repository structure

```
grantworld-platform/
├── apps/
│   ├── web/          # Next.js 14 frontend + REST API v1 (route handlers)
│   │   ├── app/(public)/    # homepage, catalog, search, countries, categories, pricing, auth…
│   │   ├── app/dashboard/   # user cabinet (14 sections)
│   │   ├── app/partner/     # B2B cabinet (5 sections)
│   │   ├── app/admin/       # control center (14 sections)
│   │   ├── app/api/v1/      # REST API: grants, search, matching, ingest, admin…
│   │   ├── components/      # design system + interactive clients
│   │   └── lib/             # store, matching engine, NL search, AI writer, budget
│   └── api/          # NestJS backend (PostgreSQL/Prisma) — production persistence
│       ├── prisma/schema.prisma   # 30 tables, indexed
│       └── src/                   # auth, grants, reference, sources, matching, billing, admin, ingest
├── workers/
│   └── ingestion/    # crawler pipeline + adapters (NIH ✅ live, Grants.gov, RSS)
├── docs/             # ARCHITECTURE, API, DEPLOYMENT, INGESTION, ROADMAP
└── docker-compose.yml
```

## The ingestion pipeline

```
DISCOVERY → FETCH → EXTRACT → NORMALIZE → DEDUPLICATE → VERIFY → INDEX → PUBLISH
```

- **Adapters**: official APIs first (NIH RePORTER works keyless today; Grants.gov with `GRANTS_GOV_API_KEY`), RSS/Atom generic adapter, HTML adapter template.
- **Compliance**: official APIs, permitted public pages, robots.txt respected, no technical-restriction circumvention.
- **Verification gate**: crawled records are `draft/pending` until an admin verifies them against the source — no auto-published fake grants.
- **Change history**: every re-crawl update is journaled (`GrantVersion`); expired programs are auto-closed, never silently deleted.

Full guide: `docs/INGESTION.md`.

## Roadmap (12 phases)

Phases 1–4 shipped (architecture, auth+data model, website+catalog, search+filters+matching engine). Phases 5–12 — ingestion scale-up, pgvector semantic matching, payments, API productization, white-label GA, testing/deployment hardening: see `docs/ROADMAP.md`.

## Design system

Centralized CSS tokens (`apps/web/app/globals.css`): `#F8FAFC` background, `#FFFFFF` surfaces, `#0F172A/#64748B` text, `#E2E8F0` borders, `#2563EB` accent, `#16A34A/#F59E0B/#DC2626` statuses. Change once, rebrand everywhere. Interface: English + Ukrainian, German, Polish, French, Spanish, Italian (fallback EN).

## License

MIT
