import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { normalizeDatabaseUrl } from "./url";

/** Last Alembic revision of project-study-api; `drizzle/0000_*` creates exactly that schema. */
const LEGACY_REVISION = "2c0f09dc408f";

async function createDatabaseIfMissing(connectionString: string) {
  const probe = new Client({ connectionString });
  try {
    await probe.connect();
  } catch (error) {
    if ((error as { code?: string }).code !== "3D000") throw error;
    const url = new URL(connectionString);
    const name = decodeURIComponent(url.pathname.slice(1));
    url.pathname = "/postgres";
    const admin = new Client({ connectionString: url.toString() });
    await admin.connect();
    try {
      await admin.query(`CREATE DATABASE ${admin.escapeIdentifier(name)}`);
    } finally {
      await admin.end();
    }
  } finally {
    await probe.end().catch(() => undefined);
  }
}

/** Databases created by the old API already have the baseline schema: record it as applied instead of recreating it. */
async function adoptLegacyDatabase(client: Client, migrationsFolder: string) {
  const { rows } = await client.query<{ legacy: boolean; adopted: boolean }>(
    `SELECT to_regclass('public.alembic_version') IS NOT NULL AS legacy,
            to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS adopted`,
  );
  if (!rows[0].legacy || rows[0].adopted) return;

  const revision = (await client.query<{ version_num: string }>("SELECT version_num FROM alembic_version")).rows[0]?.version_num;
  if (revision !== LEGACY_REVISION) {
    throw new Error(
      `Database is at Alembic revision ${revision ?? "(none)"}; run "alembic upgrade head" in project-study-api to reach ${LEGACY_REVISION} first`,
    );
  }
  const [baseline] = readMigrationFiles({ migrationsFolder });
  await client.query("BEGIN");
  try {
    await client.query("CREATE SCHEMA IF NOT EXISTS drizzle");
    await client.query(
      "CREATE TABLE drizzle.__drizzle_migrations (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at bigint)",
    );
    await client.query("INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES ($1, $2)", [
      baseline.hash,
      baseline.folderMillis,
    ]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

export async function runMigrations(databaseUrl: string, migrationsFolder = "drizzle") {
  const connectionString = normalizeDatabaseUrl(databaseUrl);
  await createDatabaseIfMissing(connectionString);
  const lock = new Client({ connectionString });
  const client = new Client({ connectionString });
  try {
    // Instances can start together. The lock lives in its own transaction because Neon's pooler (PgBouncer in
    // transaction mode) does not keep session-level locks; closing the connection releases it.
    await lock.connect();
    await lock.query("BEGIN");
    await lock.query("SELECT pg_advisory_xact_lock(hashtextextended('project-study:migrations', 0))");
    await client.connect();
    await adoptLegacyDatabase(client, migrationsFolder);
    await migrate(drizzle(client), { migrationsFolder });
  } finally {
    await client.end().catch(() => undefined);
    await lock.end().catch(() => undefined);
  }
}
