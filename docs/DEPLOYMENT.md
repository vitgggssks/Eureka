# GRANTWORLD — Deployment Guide

## Current live deployment (Vercel)

- Project: **grantworld** (account `babichinv-7838`) · Domain: **https://grantworld.vercel.app**
- Stack deployed: `apps/web` — full platform (frontend + API v1).
- Env vars configured on Vercel: `AUTH_SECRET` (session signing), `INGESTION_TOKEN` (enables `POST /api/v1/ingest`).
- Data mode: **in-memory demo** until `DATABASE_URL` is set (next section) — records reset on serverless cold starts.

## Connect a real database (Neon / Supabase) — 5 minutes

The web app ships a Postgres persistence layer (document mode, `gw_docs` JSONB table, auto-bootstrapped). Setting one env var switches the whole platform to durable storage:

### Neon (recommended, serverless Postgres)

1. Create a project at https://neon.tech (free tier is enough to start).
2. Copy the connection string: `postgresql://user:pass@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`
3. Set it on Vercel:
   ```bash
   vercel env add DATABASE_URL production
   # paste the connection string
   vercel --prod   # redeploy
   ```
   (or via Vercel Dashboard → project grantworld → Settings → Environment Variables)
4. Redeploy. On first boot the platform:
   - creates `gw_docs` automatically,
   - bootstraps `admin@grantworld.io` (password from `ADMIN_PASSWORD` env, default `admin123` — change it),
   - starts empty of grants — **real records arrive via crawlers** (next section).

### Supabase

Same steps; use the **Connection pooling** string (port 6543, `pgbouncer=true`) for serverless.

### Local development without a server

`DATABASE_URL=pglite:` runs an embedded real Postgres (PGlite) with data in `./.pglite-data` — the same code path as Neon, zero setup.

### Notes on the persistence mode

- Document mode (JSONB) is honest demo-to-production persistence: full platform durability at catalog scale (thousands of records). For the relational 30-table model with indexes, pgvector and tenancy, deploy `apps/api` (NestJS + Prisma) via docker-compose — the schema is ready in `apps/api/prisma/schema.prisma`.
- Verifying persistence: register a user, run a crawl, restart/redeploy — everything survives (verified in CI against embedded Postgres).

## Run crawls against production

Once `DATABASE_URL` is set (records persist), schedule crawls:

```bash
cd workers/ingestion && npm i
export INGESTION_TOKEN=<the token configured on Vercel>

npx tsx src/cli.ts --source nih-reporter --endpoint https://grantworld.vercel.app/api/v1/ingest --token $INGESTION_TOKEN --limit 20
npx tsx src/cli.ts --source uk-gtr        --endpoint https://grantworld.vercel.app/api/v1/ingest --token $INGESTION_TOKEN --limit 20
npx tsx src/cli.ts --source openaire      --endpoint https://grantworld.vercel.app/api/v1/ingest --token $INGESTION_TOKEN --limit 20
npx tsx src/cli.ts --source grants-gov    --endpoint https://grantworld.vercel.app/api/v1/ingest --token $INGESTION_TOKEN --limit 20  # needs GRANTS_GOV_API_KEY
```

Cron example (`0 */12 * * *`) or BullMQ repeatable jobs — see `docs/INGESTION.md`.

## Full stack with Docker (NestJS API + Postgres + Redis)

```bash
JWT_SECRET=$(openssl rand -hex 32) INGESTION_TOKEN=$(openssl rand -hex 24) docker compose up -d --build
# web :3000 · api :4000 · postgres :5432 · redis :6379 · opensearch (--profile search)
```

## Environment variables (web)

| Var | Purpose |
|---|---|
| `AUTH_SECRET` | HMAC secret for session cookies (set ✅) |
| `INGESTION_TOKEN` | enables `POST /api/v1/ingest` (set ✅) |
| `DATABASE_URL` | Postgres (Neon/Supabase) or `pglite:` for local — **the DB switch** |
| `ADMIN_PASSWORD` | bootstrap admin password on fresh DB |
| `STRIPE_SECRET_KEY` | activates real checkout (optional) |
| `GRANTS_GOV_API_KEY` | crawler-side env for Grants.gov adapter |

## Health & monitoring

- `GET /api/v1/analytics` — catalog + engagement counters.
- Source health per source (`lastRunAt/lastStatus/lastFound/lastError`) in **Admin → Sources & Crawlers**.
- Serverless cold starts log `[gw:pg] hydrated: N rows`.
