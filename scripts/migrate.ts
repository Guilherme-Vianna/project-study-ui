import { runMigrations } from "../src/server/db/migrate";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
await runMigrations(process.env.DATABASE_URL);
console.log("Database schema is up to date");
