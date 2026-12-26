import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string({ error: "DATABASE_URL is not set" }).trim().min(1, "DATABASE_URL is not set"),
  DB_POOL_SIZE: z.coerce.number().int().positive().default(10),
  RUN_MIGRATIONS_ON_STARTUP: z.stringbool().default(true),
});

let cached: z.infer<typeof schema> | undefined;

export function env() {
  cached ??= schema.parse(process.env);
  return cached;
}
