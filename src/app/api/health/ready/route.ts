import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/server/db/client";
import { logError } from "@/server/log";

export async function GET() {
  await connection();
  try {
    await db().execute(sql`SELECT 1`);
    return Response.json({ status: "ok", database: "ok" });
  } catch (error) {
    logError("readiness check failed", error);
    return Response.json({ status: "error", database: "unavailable" }, { status: 503 });
  }
}
