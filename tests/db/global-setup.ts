import { runMigrations } from "../../src/server/db/migrate";

export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/app_test";

export default async function setup() {
  await runMigrations(TEST_DATABASE_URL);
}
