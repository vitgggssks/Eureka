# GRANTWORLD — Deployment Guide

## Current live deployment (Vercel)

- Project: **grantworld** (account `babichinv-7838`)
- Domain: **https://grantworld.vercel.app** (+ `grantworld-babichinv-7838s-projects.vercel.app`)
- What's deployed: `apps/web` — full platform (frontend + API v1 + demo store).
- Notes: the in-process demo store resets on serverless cold starts. Set the env vars below for a persistent deployment.

### Vercel environment variables

| Var | Purpose |
|---|---|
| `AUTH_SECRET` | HMAC secret for session cookies (required in production) |
| `INGESTION_TOKEN` | enables `POST /api/v1/ingest` |
| `STRIPE_SECRET_KEY` | activates real checkout (optional) |
| `INGESTION_WORKER_URL` | lets admin "Run now" queue crawls (optional) |
| `DATABASE_URL` | switch store to Postgres-backed adapter (optional) |

## Full stack with Docker

```bash
JWT_SECRET=$(openssl rand -hex 32) INGESTION_TOKEN=$(openssl rand -hex 24) \
docker compose up -d --build
```

Services: `web :3000`, `api :4000`, `postgres :5432`, `redis :6379`, optional `opensearch :9200` (`--profile search`), optional crawler (`--profile crawler`).

The API container runs `prisma migrate deploy && prisma db seed` on boot.

## Scheduled crawling (production)

Option 1 — cron host:
```bash
# every 12h
0 */12 * * * cd workers/ingestion && npx tsx src/cli.ts --source nih-reporter \
  --endpoint https://your-api/api/v1/ingest --token $INGESTION_TOKEN --limit 50 >> /var/log/gw-crawl.log
```
Option 2 — BullMQ repeatable jobs inside the API deployment (adapter point: `src/sources/scheduler.ts`, roadmap Phase 5).

## Grants.gov activation

1. Request a key: https://open.gsa.gov/api/grants-api/
2. Export `GRANTS_GOV_API_KEY=…`
3. `npx tsx src/cli.ts --source grants-gov --endpoint … --token … --limit 50`

## S3 document storage (MinIO local / S3 prod)

```
S3_ENDPOINT=http://minio:9000  S3_BUCKET=grantworld-docs
S3_ACCESS_KEY=…  S3_SECRET_KEY=…
```
Wire in `apps/api/src/documents/` (roadmap Phase 7): presigned upload URLs, AV scan hook, per-user ACLs.

## Health & monitoring

- `GET /api/v1/analytics` — catalog + engagement counters.
- NestJS `/api/v1/health` liveness (Phase 12: add `/metrics` Prometheus endpoint + Grafana dashboard JSON in `docs/`).
- Source health is tracked per source (`lastRunAt`, `lastStatus`, `lastFound`, `lastError`) and surfaced in Admin → Sources.
