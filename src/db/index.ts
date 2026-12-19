import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

/**
 * True when a Postgres DATABASE_URL is configured.
 *
 * When false the app runs on a built-in in-memory store (demo mode) so the
 * product works on Vercel out of the box without provisioning a database.
 * Set DATABASE_URL (e.g. a free Neon/Supabase Postgres URL) for persistent
 * storage — no code changes needed.
 */
export const hasDatabase = Boolean(databaseUrl);

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool = hasDatabase
  ? (globalForDb.__arenaNextJsPostgresqlPool ??
    new Pool({
      connectionString: databaseUrl,
    }))
  : null;

if (hasDatabase && process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool!;
}

export const db = (pool ? drizzle(pool) : null) as
  | ReturnType<typeof drizzle>
  | null;
