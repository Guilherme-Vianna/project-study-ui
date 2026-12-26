const LOCAL_HOSTS = new Set(["", "localhost", "127.0.0.1", "[::1]", "db"]);

/**
 * Accepts provider URLs (Neon) and the SQLAlchemy ones used by the old API (`postgresql+asyncpg://`).
 * Remote databases always use TLS with certificate verification; set `sslmode=no-verify` to opt out.
 */
export function normalizeDatabaseUrl(value: string): string {
  const url = new URL(value.trim().replace(/^postgres(ql)?(\+\w+)?:/, "postgresql:"));
  const sslMode = url.searchParams.get("sslmode") ?? url.searchParams.get("ssl");
  url.searchParams.delete("channel_binding");
  url.searchParams.delete("ssl");
  if (!sslMode && LOCAL_HOSTS.has(url.hostname)) return url.toString();
  const mode = sslMode ?? "require";
  url.searchParams.set("sslmode", ["require", "prefer", "allow", "verify-ca"].includes(mode) ? "verify-full" : mode);
  return url.toString();
}
