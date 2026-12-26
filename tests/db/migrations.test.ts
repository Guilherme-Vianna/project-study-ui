import { readFileSync } from "node:fs";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runMigrations } from "@/server/db/migrate";
import { normalizeDatabaseUrl } from "@/server/db/url";
import { TEST_DATABASE_URL } from "./global-setup";

const name = `migrations_${process.pid}`;
const url = Object.assign(new URL(TEST_DATABASE_URL), { pathname: `/${name}` }).toString();

async function query(connectionString: string, sql: string) {
  const client = new Client({ connectionString });
  await client.connect();
  try {
    return (await client.query(sql)).rows;
  } finally {
    await client.end();
  }
}

describe("migrations", () => {
  beforeAll(async () => {
    const [baseline] = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8")).entries as { tag: string }[];
    await query(TEST_DATABASE_URL, `CREATE DATABASE ${name}`);
    await query(url, readFileSync(`drizzle/${baseline.tag}.sql`, "utf8"));
    await query(url, "CREATE TABLE alembic_version (version_num text); INSERT INTO alembic_version VALUES ('e4361fca6885')");
  });
  afterAll(() => query(TEST_DATABASE_URL, `DROP DATABASE IF EXISTS ${name} WITH (FORCE)`));

  it("adopts a database created by the old API, but only at its last revision", async () => {
    await expect(runMigrations(url)).rejects.toThrow(/alembic upgrade head/);
    await query(url, "UPDATE alembic_version SET version_num = '2c0f09dc408f'");
    await Promise.all([runMigrations(url), runMigrations(url), runMigrations(url)]);
    expect(await query(url, "SELECT count(*)::int AS applied FROM drizzle.__drizzle_migrations")).toEqual([{ applied: 2 }]);
  });

  it("accepts provider and SQLAlchemy connection strings", () => {
    expect(normalizeDatabaseUrl("postgresql+asyncpg://u:p@localhost:5432/app")).toBe("postgresql://u:p@localhost:5432/app");
    expect(normalizeDatabaseUrl("postgresql://u:p@x.neon.tech/db?sslmode=require&channel_binding=require")).toBe(
      "postgresql://u:p@x.neon.tech/db?sslmode=verify-full",
    );
  });
});
