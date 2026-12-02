# GRANTWORLD REST API v1

Base URL (web deployment): `https://grantworld.vercel.app/api/v1`
Base URL (NestJS backend): `http://localhost:4000/api/v1`

## Authentication

| Method | How |
|---|---|
| Session (browser) | HttpOnly cookie `gw_session` (set by `/auth/login`, `/auth/register`) |
| API key | Header `Authorization: Bearer gw_live_…` (create in Partner → API Management) |
| Ingestion | Header `Authorization: Bearer <INGESTION_TOKEN>` (env) — `/ingest` and admin mutations only |

Rate limits: 60 req/min per API key (in-memory sliding window in demo mode; Redis-backed in production).

## Public endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/grants` | Catalog. Query: `q, country, type (state/international/municipal/communal/private), category, group, minAmount, maxAmount, open=1, rolling=1, deadlineBefore, sort (newest/deadline/amount_desc), page, limit` |
| GET | `/grants/{slug}` | Grant details (full GrantProgram) |
| GET | `/grants/search?q=…` | **Natural-language search.** Example: `?q=Find grants for a Ukrainian manufacturing company looking for €100,000 to build a renewable energy production facility` → `{ interpretation, confidence, items }` |
| GET | `/countries` | Reference dictionary + program counts |
| GET | `/categories` | 16 funding categories + counts |
| GET | `/analytics` | Real platform stats (catalog composition + view/click counters) |
| GET | `/sources` | Registered ingestion sources with health status |

## Authenticated (session/API key)

| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | `{ email, password (≥8), name, role: user\|partner }` |
| POST | `/auth/login` | `{ email, password }` → session cookie / JWT (NestJS) |
| POST | `/auth/logout` | clears session |
| GET | `/auth/me` | current user + organization + subscription |
| POST | `/matching` | Org profile → scored matches with met/unmet criteria, reasons, recommendations |
| GET/POST | `/saved` | list / toggle saved grant `{ grantId }` |
| GET/POST | `/applications` | pipeline list / create `{ grantId }` |
| PATCH/DELETE | `/applications/{id}` | move status / remove |
| POST | `/billing/subscribe` | `{ planCode, billing: monthly\|yearly, promoCode? }` |
| POST | `/billing/cancel` | cancel at period end |
| GET/POST/DELETE | `/apikeys` | manage API keys |
| POST | `/partner/grants` | (partner role) create program → `draft/pending` |
| POST | `/contact` | `{ name, email, subject, message }` |

## Admin (role: admin)

| Method | Path | Description |
|---|---|---|
| GET | `/admin/actions?queue=verification` | records pending verification |
| POST | `/admin/actions` | `{ action, id, value? }` where action ∈ `verify_grant, reject_grant, close_grant, toggle_source, run_source, toggle_agent, create_tenant` |
| GET/POST | `/sources` | list / register source (admin) |

## Ingestion

| Method | Path | Description |
|---|---|---|
| POST | `/ingest` | `Authorization: Bearer $INGESTION_TOKEN`. Body `{ source_id, items: GrantRecord[] }`. Records land `draft/pending`. 501 when not configured — no silent simulation. |

## Webhooks

Phase 11 scope: outbound webhooks on `grant.published`, `application.status_changed`, `source.crawl_finished` with HMAC signatures. Stub config ships in `apps/api/src/webhooks/` (roadmap).

## Examples

```bash
# NL search
curl "https://grantworld.vercel.app/api/v1/grants/search?q=education%20grants%20for%20Polish%20NGOs%20this%20month"

# API-key authenticated catalog page 2
curl -H "Authorization: Bearer gw_live_xxx" "https://grantworld.vercel.app/api/v1/grants?page=2&country=UA&open=1"

# Ingest a batch
curl -X POST https://grantworld.vercel.app/api/v1/ingest \
  -H "Authorization: Bearer $INGESTION_TOKEN" -H "Content-Type: application/json" \
  -d '{"source_id":"nih-reporter","items":[{"title":"…","source_url":"https://…"}]}'
```
