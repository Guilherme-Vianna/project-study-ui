import "server-only";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/server/env";
import { logError } from "@/server/log";
import * as schema from "./schema";
import { normalizeDatabaseUrl } from "./url";

export type Database = NodePgDatabase<typeof schema>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

// Next.js reloads modules in development; keeping the pool on globalThis avoids leaking connections.
const holder = globalThis as unknown as { projectStudyDb?: Database & { $client: Pool } };

function connect() {
  const pool = new Pool({ connectionString: normalizeDatabaseUrl(env().DATABASE_URL), max: env().DB_POOL_SIZE });
  pool.on("error", (error) => logError("idle database connection failed", error));
  return drizzle(pool, { schema });
}

export function db() {
  holder.projectStudyDb ??= connect();
  return holder.projectStudyDb;
}
