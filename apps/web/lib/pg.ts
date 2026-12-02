import { Pool } from "pg";

/* ============================================================
   Postgres persistence adapter (document mode).
   Activates automatically when DATABASE_URL is set:
   - Neon / Supabase / RDS / any Postgres → pg Pool (SSL auto)
   - "pglite:<dir>" → embedded real Postgres (PGlite) for local/dev
   Stores collections as JSONB rows in one table — survives
   serverless cold starts. Relational production schema: apps/api.
   ============================================================ */

export interface PgLike {
  query(sql: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
}

let client: PgLike | null = null;
let bootstrapped = false;

export function hasPg(): boolean {
  return !!process.env.DATABASE_URL;
}

export async function getPg(): Promise<PgLike> {
  if (client) return client;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");

  if (url.startsWith("pglite:")) {
    // Embedded real Postgres (Postgres compiled to WASM) — local testing without a server.
    const { PGlite } = await import("@electric-sql/pglite");
    const dir = url === "pglite:" ? (process.env.PGLITE_DIR || "./.pglite-data") : url.slice("pglite:".length) || "./.pglite-data";
    client = new PGlite(dir) as unknown as PgLike;
    return client;
  }

  const needsSsl = /sslmode=require|neon\.tech|supabase\.(co|com)|render\.com|azure\.com/i.test(url) ||
    process.env.PGSSLMODE === "require";
  client = new Pool({
    connectionString: url,
    max: 5,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    connectionTimeoutMillis: 15000,
    idleTimeoutMillis: 20000
  });
  return client;
}

/** Test hook: inject a client directly. */
export function _setPgClientForTest(c: PgLike): void {
  client = c;
  bootstrapped = false;
}

const DDL = `
CREATE TABLE IF NOT EXISTS gw_docs (
  col        TEXT NOT NULL,
  id         TEXT NOT NULL,
  data       JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (col, id)
)`;

export async function pgBootstrap(): Promise<void> {
  if (bootstrapped) return;
  const pg = await getPg();
  await pg.query(DDL);
  bootstrapped = true;
}

export async function pgSave(col: string, id: string, data: unknown): Promise<void> {
  const pg = await getPg();
  await pgBootstrap();
  await pg.query(
    `INSERT INTO gw_docs (col, id, data) VALUES ($1, $2, $3::jsonb)
     ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [col, id, JSON.stringify(data)]
  );
}

export async function pgDelete(col: string, id: string): Promise<void> {
  const pg = await getPg();
  await pgBootstrap();
  await pg.query(`DELETE FROM gw_docs WHERE col = $1 AND id = $2`, [col, id]);
}

export async function pgLoadAll(): Promise<Array<{ col: string; data: unknown }>> {
  const pg = await getPg();
  await pgBootstrap();
  const res = await pg.query(`SELECT col, data FROM gw_docs`);
  return res.rows as Array<{ col: string; data: unknown }>;
}
