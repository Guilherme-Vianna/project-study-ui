import "server-only";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import { personName } from "@/lib/people";
import { ACTING_AS_COOKIE } from "@/lib/routes";
import { db } from "@/server/db/client";
import { students, teachers } from "@/server/db/schema";
import type { SessionUser } from "./session";

/** `next build` always sets "production", so a deployed app ignores the cookie even if someone forges it. */
export const canActAs = () => process.env.NODE_ENV === "development";

export const findActedUser = cache(async (uid: string): Promise<SessionUser | null> => {
  const [[teacher], [student]] = await Promise.all(
    [teachers, students].map((table) =>
      db().select({ firstName: table.firstName, lastName: table.lastName }).from(table).where(eq(table.firebaseUid, uid)),
    ),
  );
  const person = teacher ?? student;
  return person ? { uid, email: null, name: personName(person) || null, picture: null } : null;
});

/** The person a developer chose to act as; `null` goes back to who signed in. */
export async function getActedUser(): Promise<SessionUser | null> {
  if (!canActAs()) return null;
  const uid = (await cookies()).get(ACTING_AS_COOKIE)?.value;
  return uid ? findActedUser(uid) : null;
}
