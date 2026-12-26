import { z } from "zod";

const optional = z
  .string()
  .trim()
  .transform((value) => value || undefined)
  .optional();

const schema = z.object({
  DATABASE_URL: z.string({ error: "DATABASE_URL is not set" }).trim().min(1, "DATABASE_URL is not set"),
  DB_POOL_SIZE: z.coerce.number().int().positive().default(10),
  RUN_MIGRATIONS_ON_STARTUP: z.stringbool().default(true),
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: optional,
  FIREBASE_CREDENTIALS_BASE64: optional,
});

let cached: z.infer<typeof schema> | undefined;

export function env() {
  cached ??= schema.parse(process.env);
  return cached;
}
