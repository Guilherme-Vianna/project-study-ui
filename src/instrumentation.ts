export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { existsSync } = await import("node:fs");
    // On Vercel the Proxy is a separate function, which runs this too but ships without `drizzle/` and never uses the database.
    if (process.env.VERCEL && !existsSync("drizzle")) return;
    const { env } = await import("@/server/env");
    if (!env().RUN_MIGRATIONS_ON_STARTUP) return;
    const { runMigrations } = await import("@/server/db/migrate");
    await runMigrations(env().DATABASE_URL);
  }
}
